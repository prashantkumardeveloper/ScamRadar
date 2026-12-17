import React from "react";
import Link from "next/link";
import { ShieldCheck, Mail, Phone, ExternalLink } from "lucide-react";
import { APP_CONFIG, DEVELOPER_CONFIG } from "@/config/developer";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/90 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <ShieldCheck className="h-5 w-5 text-teal-400" />
              <span className="text-lg font-bold">{APP_CONFIG.name}</span>
            </div>
            <p className="text-sm font-medium text-teal-400">{APP_CONFIG.tagline}</p>
            <p className="text-xs leading-relaxed text-slate-400">
              AI-assisted scam screening for suspicious SMS, WhatsApp messages, URLs, UPI requests,
              QR codes, and screenshots. Built for everyday digital safety.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Security Tools
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/analyze/message" className="hover:text-teal-300">Message Analyzer</Link></li>
              <li><Link href="/analyze/url" className="hover:text-teal-300">URL Security Analyzer</Link></li>
              <li><Link href="/analyze/upi" className="hover:text-teal-300">UPI Request Checker</Link></li>
              <li><Link href="/analyze/qr" className="hover:text-teal-300">QR Code Scanner</Link></li>
              <li><Link href="/analyze/screenshot" className="hover:text-teal-300">Screenshot OCR Analyzer</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform & Official Help
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/intelligence" className="hover:text-teal-300">Scam Intelligence</Link></li>
              <li><Link href="/about" className="hover:text-teal-300">About ScamRadar</Link></li>
              <li><Link href="/privacy" className="hover:text-teal-300">Privacy Policy</Link></li>
              <li><Link href="/contact" className="hover:text-teal-300">Contact & Support</Link></li>
              {APP_CONFIG.officialPortals.map((portal) => (
                <li key={portal.url}>
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                  >
                    {portal.name}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-navy-900/70 p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-teal-400">
              Contact & Support
            </h3>
            <p className="text-sm font-semibold text-white">{DEVELOPER_CONFIG.name}</p>
            <p className="mb-3 text-xs text-slate-400">{DEVELOPER_CONFIG.role}</p>
            <div className="space-y-2 text-xs">
              <a
                href={DEVELOPER_CONFIG.emailHref}
                className="flex items-center gap-2 text-slate-200 hover:text-teal-300 break-all"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                {DEVELOPER_CONFIG.email}
              </a>
              <a
                href={DEVELOPER_CONFIG.mobileHref}
                className="flex items-center gap-2 text-slate-200 hover:text-teal-300"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                {DEVELOPER_CONFIG.mobile}
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>{DEVELOPER_CONFIG.footerCredit}</p>
          <p>
            ScamRadar provides automated risk screening only; a low score is not proof of safety.
          </p>
        </div>
      </div>
    </footer>
  );
}
