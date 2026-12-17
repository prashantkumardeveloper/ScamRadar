import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  IndianRupee,
  Link2,
  Lock,
  Mail,
  MessageSquareWarning,
  Phone,
  QrCode,
  Radar,
  ScanText,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { APP_CONFIG, DEVELOPER_CONFIG } from "@/config/developer";
import { Badge, Button, Card, CardContent } from "@/components/ui/primitives";

const CORE_FEATURES = [
  {
    href: "/analyze/message",
    icon: MessageSquareWarning,
    title: "Smart Message Analyzer",
    desc: "Detects fake KYC, lottery traps, authority impersonation, and urgency coercion in English, Hindi, and Hinglish.",
  },
  {
    href: "/analyze/url",
    icon: Link2,
    title: "URL Security Analyzer",
    desc: "SSRF-protected inspection checking brand typosquatting, URL shorteners, RDAP domain age, TLS certificates, and phishing feeds.",
  },
  {
    href: "/analyze/upi",
    icon: IndianRupee,
    title: "UPI Payment Checker",
    desc: "Parses upi://pay links, flags Pay vs Collect deception, detects payee mismatches, and warns against PIN-to-receive traps.",
  },
  {
    href: "/analyze/qr",
    icon: QrCode,
    title: "QR Code Scanner",
    desc: "Decodes uploaded QR images locally and on-server to reveal hidden URLs or UPI payment details before you act.",
  },
  {
    href: "/analyze/screenshot",
    icon: ScanText,
    title: "Screenshot Analyzer",
    desc: "Extracts text from suspicious WhatsApp or SMS screenshots via OCR and runs full scam pattern + ML screening.",
  },
  {
    href: "/trusted-circle",
    icon: Users,
    title: "Trusted Circle",
    desc: "Get a second opinion from family or trusted contacts—alerts are sent only after your explicit confirmation.",
  },
];

const DEMO_EXAMPLES = [
  {
    channel: "SMS (English)",
    snippet: "URGENT: Your SBI YONO account will be blocked today. Complete PAN KYC at http://sbi-kyc-update.xyz",
    verdict: "Likely Scam",
    score: 91,
    signals: ["Fake KYC / Account Freeze Threat", "Brand Typosquatting (SBI)", "Curated Phishing Feed Hit"],
  },
  {
    channel: "WhatsApp (Hinglish)",
    snippet: "Aapko PhonePe par Rs 2,499 cashback mila hai! Cashback lene ke liye request accept karke UPI PIN daalein.",
    verdict: "Likely Scam",
    score: 94,
    signals: ["UPI PIN / QR Coercion to Receive Money", "Cashback Lure", "ML Classifier High Similarity"],
  },
  {
    channel: "Bank Alert (Legitimate)",
    snippet: "HDFC Bank: Never share your OTP, ATM PIN, or CVV with anyone. Bank never asks for confidential details.",
    verdict: "Safe",
    score: 6,
    signals: ["Security Advisory Language", "No Unsafe Links or Credential Harvesting"],
  },
];

export default function LandingPage() {
  return (
    <div className="cyber-grid">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[700px] -translate-x-1/2 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Badge className="border-teal-500/30 bg-teal-500/10 text-teal-300">
                <Radar className="h-3.5 w-3.5" />
                Multilingual AI Scam Shield • English, Hindi &amp; Hinglish
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                {APP_CONFIG.name}:{" "}
                <span className="bg-gradient-to-r from-teal-300 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
                  {APP_CONFIG.tagline}
                </span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Verify suspicious SMS messages, WhatsApp forwards, phishing links, UPI collect requests,
                QR codes, and screenshots before clicking or paying. Designed for families, senior citizens,
                students, first-time digital payment users, and small businesses.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/analyze/message">
                  <Button size="lg" variant="primary">
                    Start Scanning Free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/analyze/qr">
                  <Button size="lg" variant="secondary">
                    <QrCode className="h-4 w-4 text-teal-400" />
                    Scan a QR Code
                  </Button>
                </Link>
                <Link href="/intelligence">
                  <Button size="lg" variant="outline">
                    View Scam Intelligence
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-slate-800/90 pt-6 text-xs text-slate-400 sm:max-w-lg">
                <div>
                  <p className="text-base font-bold text-white">0–100</p>
                  <p>Explainable Risk Score</p>
                </div>
                <div>
                  <p className="text-base font-bold text-white">5 Scanners</p>
                  <p>SMS, URL, UPI, QR, OCR</p>
                </div>
                <div>
                  <p className="text-base font-bold text-white">Privacy-First</p>
                  <p>Opt-in history only</p>
                </div>
              </div>
            </div>

            {/* Hero Preview Card (Clearly labelled demo preview) */}
            <div className="lg:col-span-5">
              <Card className="glass-card border-teal-500/25 p-1">
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                      Demo Detection Preview
                    </span>
                    <Badge className="border-rose-500/40 bg-rose-500/15 text-rose-300">
                      Likely Scam • 91/100
                    </Badge>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-navy-950 p-3.5 text-sm text-slate-200">
                    &ldquo;URGENT: Your SBI YONO account will be{" "}
                    <mark className="rounded bg-rose-500/25 px-1 text-rose-200">blocked today</mark>.
                    Complete{" "}
                    <mark className="rounded bg-rose-500/25 px-1 text-rose-200">PAN KYC</mark> at{" "}
                    <span className="font-mono text-amber-300">http://sbi-kyc-update.xyz</span>&rdquo;
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <ShieldAlert className="h-4 w-4 text-rose-400" />
                      <span>Fake KYC threat + unofficial .xyz domain impersonating SBI</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-teal-400" />
                      <span>Action: Do not click. Verify only inside official YONO SBI app.</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">How ScamRadar Works</h2>
          <p className="mt-2 text-sm text-slate-400">
            Transparent, multi-layer risk evaluation combining machine learning with deterministic cybersecurity checks.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Submit Suspicious Input",
              desc: "Paste an SMS/WhatsApp message, suspicious link, UPI request, or upload a QR code or screenshot.",
            },
            {
              step: "02",
              title: "Explainable AI + Rule Analysis",
              desc: "Our TF-IDF + Logistic Regression model and multilingual pattern engine inspect text alongside SSRF-safe URL & UPI checks.",
            },
            {
              step: "03",
              title: "Clear Verdict & Safe Action",
              desc: "Receive Safe, Suspicious, or Likely Scam with highlighted phrases, Trusted Circle alert option, and official reporting portals.",
            },
          ].map((item) => (
            <Card key={item.step} className="p-6">
              <div className="text-xs font-bold tracking-widest text-teal-400">STEP {item.step}</div>
              <h3 className="mt-2 text-lg font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Core Features */}
      <section className="border-y border-slate-800/80 bg-navy-900/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">Core Protection Modules</h2>
              <p className="mt-2 text-sm text-slate-400">
                Every tool explains why something is flagged—never a black-box score.
              </p>
            </div>
            <Link href="/about">
              <Button variant="outline" size="sm">View ML Evaluation Metrics</Button>
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link key={feat.href} href={feat.href} className="group">
                  <Card className="h-full p-6 transition-all group-hover:border-teal-500/50 group-hover:-translate-y-0.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-white group-hover:text-teal-300">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo Scam Detection Examples */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Example Detection Results</h2>
            <p className="text-sm text-slate-400">
              Clearly labelled demo examples showing how ScamRadar distinguishes scam coercion from legitimate alerts.
            </p>
          </div>
          <Badge className="w-fit border-sky-500/40 bg-sky-500/10 text-sky-300">
            Demo Data Examples
          </Badge>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {DEMO_EXAMPLES.map((ex, i) => (
            <Card key={i} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">{ex.channel} (Demo)</span>
                  <Badge
                    className={
                      ex.verdict === "Likely Scam"
                        ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                        : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    }
                  >
                    {ex.verdict} • {ex.score}/100
                  </Badge>
                </div>
                <p className="mt-3 rounded-xl border border-slate-800 bg-navy-950 p-3 text-xs leading-relaxed text-slate-200">
                  {ex.snippet}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ex.signals.map((s) => (
                  <span
                    key={s}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Security & Privacy + Developer Section */}
      <section className="border-t border-slate-800/80 bg-navy-900/50 py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center gap-2 text-teal-400">
              <Lock className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">Security &amp; Privacy</span>
            </div>
            <h3 className="mt-2 text-xl font-bold text-white">Built with Zero-Trust &amp; Opt-In Privacy</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>
                  <strong>Opt-In History:</strong> Scans are never saved unless you explicitly save a report or turn on auto-save.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>
                  <strong>SSRF-Hardened URL Inspection:</strong> Private IPs, localhost, and unsafe URL schemes are blocked before any request.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <span>
                  <strong>Honest Limitations:</strong> A low score is never presented as proof of safety, and no UPI payee is claimed verified.
                </span>
              </li>
            </ul>
          </Card>

          <Card className="border-teal-500/25 p-6">
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              Developer &amp; Maintainer
            </div>
            <h3 className="mt-2 text-xl font-bold text-white">{DEVELOPER_CONFIG.name}</h3>
            <p className="text-sm text-sky-300">{DEVELOPER_CONFIG.role}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{DEVELOPER_CONFIG.bio}</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <a
                href={DEVELOPER_CONFIG.emailHref}
                className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-navy-950 p-3 text-xs text-slate-200 hover:border-teal-400"
              >
                <Mail className="h-4 w-4 shrink-0 text-teal-400" />
                <span className="truncate">{DEVELOPER_CONFIG.email}</span>
              </a>
              <a
                href={DEVELOPER_CONFIG.mobileHref}
                className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-navy-950 p-3 text-xs text-slate-200 hover:border-teal-400"
              >
                <Phone className="h-4 w-4 shrink-0 text-teal-400" />
                <span>{DEVELOPER_CONFIG.mobile}</span>
              </a>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
