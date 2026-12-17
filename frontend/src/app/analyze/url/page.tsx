"use client";

import React, { useState } from "react";
import { Globe, Link2, Loader2, Lock, ShieldCheck } from "lucide-react";
import { apiRequest, RiskAnalysisResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { RiskResultPanel } from "@/components/RiskResultPanel";

const URL_SAMPLES = [
  { label: "Phishing KYC Domain", url: "http://sbi-kyc-update.xyz/verify" },
  { label: "Shortened Link", url: "https://bit.ly/3x-demo-offer" },
  { label: "SSRF Private IP Test", url: "http://127.0.0.1:8000/admin" },
  { label: "Official Bank Site", url: "https://sbi.co.in" },
];

export default function UrlAnalyzerPage() {
  const { user } = useAuth();
  const [url, setUrl] = useState("");
  const [saveToHistory, setSaveToHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RiskAnalysisResponse | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<RiskAnalysisResponse>("/api/v1/analyze/url", {
        method: "POST",
        body: JSON.stringify({ url: url.trim(), save_to_history: saveToHistory }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "URL analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const meta = (result?.metadata || {}) as {
    hostname?: string;
    scheme?: string;
    ssrf_blocked?: boolean;
    resolved_ips?: string[];
    tls_info?: { tls_valid?: boolean | null; issuer?: string; expires_at?: string; error?: string } | null;
    rdap_info?: { available?: boolean; age_days?: number; registered_at?: string; reason?: string } | null;
    redirect_chain?: string[];
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-teal-400">
          <Link2 className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">URL Security Analyzer</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Inspect Suspicious Links Safely (SSRF-Protected)
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Checks typosquatting, URL shorteners, RDAP domain age, TLS certificates, redirect chains, and private-network blocks.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Demo Test URLs:</span>
            {URL_SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setUrl(s.url)}
                className="rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1 text-xs text-slate-200 hover:border-teal-400"
              >
                {s.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div>
              <label htmlFor="url-input" className="mb-1.5 block text-xs font-medium text-slate-300">
                Website URL
              </label>
              <input
                id="url-input"
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example-link.com/verify"
                className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 py-3 font-mono text-sm text-white focus:border-teal-400 focus:outline-none"
              />
            </div>

            {user && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={saveToHistory}
                  onChange={(e) => setSaveToHistory(e.target.checked)}
                  className="accent-teal-400"
                />
                Save this URL scan to my private history
              </label>
            )}

            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Inspecting URL..." : "Inspect URL Safely"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <>
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Technical Domain &amp; TLS Telemetry</h2>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-navy-950 p-3.5">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Globe className="h-3.5 w-3.5 text-teal-400" />
                  <span>Host &amp; SSRF Guard</span>
                </div>
                <p className="mt-1.5 font-mono text-white">{meta.hostname || "N/A"}</p>
                <p className="mt-1 text-slate-400">
                  SSRF Blocked: {meta.ssrf_blocked ? "Yes (Private/Unsafe)" : "No (Public/Validated)"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-navy-950 p-3.5">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Lock className="h-3.5 w-3.5 text-sky-400" />
                  <span>HTTPS / TLS Status</span>
                </div>
                <p className="mt-1.5 text-white">
                  {meta.tls_info
                    ? meta.tls_info.tls_valid === true
                      ? `Valid (${meta.tls_info.issuer})`
                      : meta.tls_info.error || "Invalid TLS"
                    : meta.scheme === "http"
                    ? "Plain HTTP (No Encryption)"
                    : "Unavailable / Not Checked"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-navy-950 p-3.5">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                  <span>RDAP Domain Age</span>
                </div>
                <p className="mt-1.5 text-white">
                  {meta.rdap_info?.available
                    ? `${meta.rdap_info.age_days} days old`
                    : meta.rdap_info?.reason || "RDAP unavailable"}
                </p>
              </div>
            </CardContent>
          </Card>

          <RiskResultPanel result={result} inputPreview={url} />
        </>
      )}
    </div>
  );
}
