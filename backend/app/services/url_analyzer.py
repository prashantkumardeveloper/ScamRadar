"""SSRF-safe URL Security Analyzer with DNS/IP validation, typosquatting, RDAP, TLS, and phishing feeds."""

from __future__ import annotations

import ipaddress
import json
import socket
import ssl
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urljoin, urlparse

import httpx

from app.core.config import get_settings
from app.core.scoring_config import DEFAULT_SCORING_CONFIG
from app.schemas.analysis import DetectedSignal
from app.services.cache_service import cache_service


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if len(a) < len(b):
        a, b = b, a
    previous = list(range(len(b) + 1))
    for i, ch_a in enumerate(a, start=1):
        current = [i]
        for j, ch_b in enumerate(b, start=1):
            cost = 0 if ch_a == ch_b else 1
            current.append(min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost))
        previous = current
    return previous[-1]


def _is_public_ip(ip_str: str) -> bool:
    """Return True ONLY if ip_str is a globally routable public IP address."""
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    return not (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_and_resolve_public_host(hostname: str) -> tuple[bool, list[str], str | None]:
    """Validate host is not a local/private IP or localhost, and verify all resolved IPs are public."""
    lowered = hostname.strip().lower().rstrip(".")
    if not lowered:
        return False, [], "Empty hostname."
    if lowered in {"localhost", "localhost.localdomain"} or lowered.endswith(".local") or lowered.endswith(".internal"):
        return False, [], f"Blocked internal hostname '{lowered}' (SSRF protection)."

    # Check IP literal directly
    try:
        ip_obj = ipaddress.ip_address(lowered)
        if not _is_public_ip(str(ip_obj)):
            return False, [str(ip_obj)], f"Blocked non-public IP literal '{ip_obj}' (SSRF protection)."
        return True, [str(ip_obj)], None
    except ValueError:
        pass

    try:
        infos = socket.getaddrinfo(lowered, None, proto=socket.IPPROTO_TCP)
    except socket.gaierror as exc:
        return False, [], f"DNS resolution failed or unavailable: {exc}"

    resolved_ips = sorted({info[4][0] for info in infos if info[4]})
    if not resolved_ips:
        return False, [], "No IP addresses returned from DNS."

    for ip_str in resolved_ips:
        if not _is_public_ip(ip_str):
            return False, resolved_ips, f"DNS resolved to non-public IP '{ip_str}' (SSRF protection blocked outbound request)."

    return True, resolved_ips, None


def _load_local_phishing_feed() -> dict[str, dict[str, str]]:
    settings = get_settings()
    feed_path = Path(settings.PHISHING_FEED_PATH)
    if not feed_path.exists():
        return {}
    try:
        data = json.loads(feed_path.read_text(encoding="utf-8"))
        return {
            entry["domain"].lower(): entry
            for entry in data.get("domains", [])
            if isinstance(entry, dict) and "domain" in entry
        }
    except Exception:
        return {}


def _detect_typosquatting(hostname: str) -> tuple[str, str] | None:
    """Detect brand impersonation or lookalike domains against protected Indian & global brands."""
    clean_host = hostname.lower().lstrip("www.")
    labels = clean_host.split(".")
    sld = labels[-2] if len(labels) >= 2 else clean_host

    for brand, official_domains in DEFAULT_SCORING_CONFIG.protected_brands.items():
        if any(clean_host == od or clean_host.endswith("." + od) for od in official_domains):
            return None  # Genuine official domain

        # Check keyword stuffing e.g., sbi-kyc-update.xyz or hdfc-verify.top
        if brand in clean_host and len(brand) >= 3:
            return brand, f"Uses official brand name '{brand}' on an unofficial domain '{clean_host}'"

        # Check edit distance on second-level domain (e.g., paytm -> paytrn / paytmm)
        if len(brand) >= 4 and abs(len(sld) - len(brand)) <= 2:
            if _levenshtein(sld, brand) == 1:
                return brand, f"Domain label '{sld}' closely mimics brand '{brand}' (typosquatting)"
    return None


def _inspect_tls_certificate(hostname: str, timeout: float) -> dict[str, Any]:
    """Perform a safe TLS handshake on an already SSRF-validated public host."""
    ctx = ssl.create_default_context()
    try:
        with socket.create_connection((hostname, 443), timeout=timeout) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                not_after = cert.get("notAfter")
                issuer_parts = dict(x[0] for x in cert.get("issuer", [])) if cert else {}
                return {
                    "tls_valid": True,
                    "issuer": issuer_parts.get("organizationName") or issuer_parts.get("commonName") or "Verified CA",
                    "expires_at": not_after,
                    "protocol": ssock.version(),
                }
    except ssl.SSLCertVerificationError as exc:
        return {"tls_valid": False, "error": f"Certificate verification failed: {exc.verify_message}"}
    except Exception as exc:
        return {"tls_valid": None, "error": f"TLS inspection unavailable: {exc}"}


def _check_rdap_domain_age(hostname: str, timeout: float) -> dict[str, Any]:
    """Query RDAP for domain registration date when live checks are enabled."""
    parts = hostname.lower().split(".")
    registrable = ".".join(parts[-2:]) if len(parts) >= 2 else hostname.lower()
    cache_key = f"rdap:{registrable}"
    cached = cache_service.get_json(cache_key)
    if cached is not None:
        return cached

    try:
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            resp = client.get(f"https://rdap.org/domain/{registrable}")
            if resp.status_code != 200:
                return {"available": False, "reason": f"RDAP returned HTTP {resp.status_code}"}
            payload = resp.json()
            reg_date = None
            for event in payload.get("events", []):
                if event.get("eventAction") in {"registration", "registered"}:
                    reg_date = event.get("eventDate")
                    break
            if not reg_date:
                return {"available": False, "reason": "RDAP response did not include registration date."}
            dt = datetime.fromisoformat(reg_date.replace("Z", "+00:00"))
            age_days = max(0, (datetime.now(timezone.utc) - dt).days)
            result = {
                "available": True,
                "registrable_domain": registrable,
                "registered_at": dt.isoformat(),
                "age_days": age_days,
            }
            cache_service.set_json(cache_key, result, ttl_seconds=3600)
            return result
    except Exception as exc:
        return {"available": False, "reason": f"RDAP lookup unavailable: {exc}"}


def _trace_redirects_safely(start_url: str, timeout: float, max_redirects: int) -> dict[str, Any]:
    """Follow redirects manually with SSRF re-validation on every hop."""
    chain = [start_url]
    current = start_url
    try:
        with httpx.Client(timeout=timeout, follow_redirects=False) as client:
            for _ in range(max_redirects):
                parsed = urlparse(current)
                if parsed.scheme not in {"http", "https"} or not parsed.hostname:
                    return {"blocked": True, "reason": "Invalid redirect URL scheme or host.", "chain": chain}
                is_pub, _, err = validate_and_resolve_public_host(parsed.hostname)
                if not is_pub:
                    return {"blocked": True, "reason": err, "chain": chain}

                resp = client.head(current)
                if resp.status_code in {301, 302, 303, 307, 308} and "location" in resp.headers:
                    next_url = urljoin(current, resp.headers["location"])
                    chain.append(next_url)
                    current = next_url
                    continue
                return {"blocked": False, "chain": chain, "final_url": current, "status_code": resp.status_code}
            return {"blocked": False, "chain": chain, "final_url": current, "max_redirects_reached": True}
    except Exception as exc:
        return {"blocked": False, "chain": chain, "error": f"Redirect check unavailable: {exc}"}


def analyze_url(raw_url: str) -> dict[str, Any]:
    """Perform SSRF-safe lexical, threat-feed, DNS, TLS, RDAP, and redirect analysis."""
    settings = get_settings()
    cleaned = raw_url.strip()
    if "://" not in cleaned and not cleaned.lower().startswith(("javascript:", "data:", "file:")):
        cleaned = f"http://{cleaned}"

    parsed = urlparse(cleaned)
    signals: list[DetectedSignal] = []
    limitations: list[str] = []

    if parsed.scheme.lower() not in {"http", "https"}:
        signals.append(
            DetectedSignal(
                code="UNSAFE_URL_SCHEME",
                label="Disallowed or Dangerous URL Scheme",
                severity="critical",
                description=f"Scheme '{parsed.scheme}' is not standard HTTP/HTTPS and may execute scripts or local files.",
                matched_text=parsed.scheme,
                weight=55.0,
            )
        )
        return {
            "normalized_url": cleaned,
            "hostname": "",
            "scheme": parsed.scheme,
            "signals": signals,
            "limitations": ["Non-HTTP(S) scheme rejected before network inspection."],
            "ssrf_blocked": True,
            "tls_info": None,
            "rdap_info": None,
            "redirect_chain": [],
        }

    hostname = (parsed.hostname or "").lower()
    if not hostname:
        signals.append(
            DetectedSignal(
                code="MALFORMED_URL",
                label="Malformed URL Structure",
                severity="high",
                description="No valid hostname could be extracted from the submitted URL.",
                matched_text=cleaned[:120],
                weight=40.0,
            )
        )
        return {
            "normalized_url": cleaned,
            "hostname": "",
            "scheme": parsed.scheme,
            "signals": signals,
            "limitations": ["Malformed URL could not be inspected."],
            "ssrf_blocked": True,
            "tls_info": None,
            "rdap_info": None,
            "redirect_chain": [],
        }

    # 1. Lexical & structural checks (zero network risk)
    if parsed.scheme.lower() == "http":
        signals.append(
            DetectedSignal(
                code="NO_HTTPS",
                label="Unencrypted HTTP Connection",
                severity="medium",
                description="URL uses plain HTTP without TLS encryption; banking or login pages should always use HTTPS.",
                matched_text="http://",
                weight=14.0,
            )
        )

    if parsed.username or parsed.password or "@" in parsed.netloc:
        signals.append(
            DetectedSignal(
                code="USERINFO_OBFUSCATION",
                label="Credential/Userinfo '@' Obfuscation",
                severity="high",
                description="URL contains '@' in the authority section, a classic trick to disguise the real destination host.",
                matched_text=parsed.netloc[:80],
                weight=26.0,
            )
        )

    if "xn--" in hostname:
        signals.append(
            DetectedSignal(
                code="PUNYCODE_HOMOGLYPH",
                label="Punycode / Internationalized Lookalike Domain",
                severity="high",
                description="Domain uses Punycode (xn--), which can conceal lookalike Unicode characters.",
                matched_text=hostname,
                weight=24.0,
            )
        )

    try:
        ipaddress.ip_address(hostname)
        signals.append(
            DetectedSignal(
                code="RAW_IP_URL",
                label="Raw IP Address Hostname",
                severity="high",
                description="URL points directly to an IP address instead of a legitimate domain name.",
                matched_text=hostname,
                weight=25.0,
            )
        )
    except ValueError:
        pass

    tld = hostname.rsplit(".", 1)[-1] if "." in hostname else ""
    if tld in DEFAULT_SCORING_CONFIG.suspicious_tlds:
        signals.append(
            DetectedSignal(
                code="SUSPICIOUS_TLD",
                label=f"High-Abuse Top-Level Domain (.{tld})",
                severity="medium",
                description=f"The '.{tld}' TLD is frequently used in disposable phishing and fake KYC campaigns.",
                matched_text=f".{tld}",
                weight=18.0,
            )
        )

    if any(hostname == s or hostname.endswith("." + s) for s in DEFAULT_SCORING_CONFIG.url_shorteners):
        signals.append(
            DetectedSignal(
                code="URL_SHORTENER",
                label="URL Shortener Hides Final Destination",
                severity="medium",
                description="Shortened links obscure the true destination domain until resolved.",
                matched_text=hostname,
                weight=16.0,
            )
        )

    if hostname.count(".") >= 3:
        signals.append(
            DetectedSignal(
                code="EXCESSIVE_SUBDOMAINS",
                label="Excessive Subdomain Nesting",
                severity="medium",
                description="Multiple nested subdomains can mimic legitimate brand URLs.",
                matched_text=hostname,
                weight=12.0,
            )
        )

    typo = _detect_typosquatting(hostname)
    if typo:
        brand, reason = typo
        signals.append(
            DetectedSignal(
                code="BRAND_TYPOSQUATTING",
                label=f"Brand Impersonation / Typosquatting ({brand.upper()})",
                severity="critical",
                description=reason,
                matched_text=hostname,
                weight=34.0,
            )
        )

    # 2. Local curated phishing feed check
    feed = _load_local_phishing_feed()
    feed_hit = feed.get(hostname)
    if feed_hit:
        signals.append(
            DetectedSignal(
                code="PHISHING_FEED_MATCH",
                label="Matched Curated Phishing Feed",
                severity="critical",
                description=f"Domain is listed in {feed_hit.get('source', 'Phishing Feed')} ({feed_hit.get('category', 'phishing')}).",
                matched_text=hostname,
                weight=45.0,
            )
        )

    # 3. SSRF Guard + Live DNS / Redirect / TLS / RDAP checks
    ssrf_blocked = False
    resolved_ips: list[str] = []
    tls_info: dict[str, Any] | None = None
    rdap_info: dict[str, Any] | None = None
    redirect_chain: list[str] = [cleaned]

    if not settings.ENABLE_LIVE_URL_CHECKS:
        # Still enforce immediate lexical/IP-literal SSRF checks without blocking on slow DNS
        is_literal_ip = False
        try:
            ipaddress.ip_address(hostname)
            is_literal_ip = True
        except ValueError:
            pass
        if is_literal_ip or hostname in {"localhost", "localhost.localdomain"} or hostname.endswith((".local", ".internal")):
            is_public, resolved_ips, ssrf_reason = validate_and_resolve_public_host(hostname)
            if not is_public and ssrf_reason and "SSRF protection" in ssrf_reason:
                ssrf_blocked = True
                signals.append(
                    DetectedSignal(
                        code="SSRF_PRIVATE_NETWORK_BLOCKED",
                        label="Private / Internal Network Target Blocked",
                        severity="critical",
                        description=ssrf_reason,
                        matched_text=hostname,
                        weight=40.0,
                    )
                )
        limitations.append("Live network checks (DNS/RDAP/TLS/redirects) disabled by configuration; lexical and feed checks ran.")
    else:
        is_public, resolved_ips, ssrf_reason = validate_and_resolve_public_host(hostname)
        if not is_public:
            if ssrf_reason and "SSRF protection" in ssrf_reason:
                ssrf_blocked = True
                signals.append(
                    DetectedSignal(
                        code="SSRF_PRIVATE_NETWORK_BLOCKED",
                        label="Private / Internal Network Target Blocked",
                        severity="critical",
                        description=ssrf_reason,
                        matched_text=hostname,
                        weight=40.0,
                    )
                )
                limitations.append("Live outbound inspection blocked by SSRF protection.")
            else:
                limitations.append(ssrf_reason or "DNS resolution unavailable.")
        else:
            redirect_res = _trace_redirects_safely(
                cleaned,
                timeout=settings.URL_CHECK_TIMEOUT_SECONDS,
                max_redirects=settings.URL_MAX_REDIRECTS,
            )
            redirect_chain = redirect_res.get("chain", [cleaned])
            if redirect_res.get("blocked"):
                ssrf_blocked = True
                signals.append(
                    DetectedSignal(
                        code="REDIRECT_SSRF_BLOCKED",
                        label="Redirect to Private/Unsafe Target Blocked",
                        severity="critical",
                        description=redirect_res.get("reason", "Redirect blocked by SSRF protection."),
                        matched_text=hostname,
                        weight=35.0,
                    )
                )
            elif len(redirect_chain) > 1:
                final_host = urlparse(redirect_chain[-1]).hostname or ""
                if final_host and final_host.lower() != hostname:
                    signals.append(
                        DetectedSignal(
                            code="CROSS_DOMAIN_REDIRECT",
                            label="Cross-Domain Redirect Detected",
                            severity="medium",
                            description=f"Redirects from '{hostname}' to '{final_host}'.",
                            matched_text=final_host,
                            weight=15.0,
                        )
                    )
            elif redirect_res.get("error"):
                limitations.append(redirect_res["error"])

            if parsed.scheme.lower() == "https" and not ssrf_blocked:
                tls_info = _inspect_tls_certificate(hostname, timeout=settings.URL_CHECK_TIMEOUT_SECONDS)
                if tls_info.get("tls_valid") is False:
                    signals.append(
                        DetectedSignal(
                            code="INVALID_TLS_CERT",
                            label="Invalid or Untrusted TLS Certificate",
                            severity="high",
                            description=tls_info.get("error", "TLS certificate validation failed."),
                            matched_text=hostname,
                            weight=25.0,
                        )
                    )
                elif tls_info.get("tls_valid") is None:
                    limitations.append(tls_info.get("error", "TLS check unavailable."))

            if not ssrf_blocked:
                rdap_info = _check_rdap_domain_age(hostname, timeout=settings.URL_CHECK_TIMEOUT_SECONDS)
                if rdap_info.get("available"):
                    age_days = rdap_info.get("age_days", 999)
                    if age_days < 30:
                        signals.append(
                            DetectedSignal(
                                code="NEWLY_REGISTERED_DOMAIN",
                                label=f"Newly Registered Domain ({age_days} days old)",
                                severity="high",
                                description="Domains created within the last 30 days are disproportionately used in active scam campaigns.",
                                matched_text=rdap_info.get("registered_at"),
                                weight=24.0,
                            )
                        )
                else:
                    limitations.append(rdap_info.get("reason", "RDAP domain age unavailable."))

    if not settings.GOOGLE_SAFE_BROWSING_API_KEY:
        limitations.append("External Google Safe Browsing API key not configured; local curated phishing feed used.")

    return {
        "normalized_url": cleaned,
        "hostname": hostname,
        "scheme": parsed.scheme.lower(),
        "resolved_ips": resolved_ips,
        "ssrf_blocked": ssrf_blocked,
        "signals": signals,
        "limitations": limitations,
        "tls_info": tls_info,
        "rdap_info": rdap_info,
        "redirect_chain": redirect_chain,
    }
