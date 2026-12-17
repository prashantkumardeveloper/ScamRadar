import React from "react";
import { ExternalLink, Mail, Phone, ShieldAlert } from "lucide-react";
import { APP_CONFIG, DEVELOPER_CONFIG } from "@/config/developer";
import { Card, CardContent, CardHeader } from "@/components/ui/primitives";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Contact &amp; Support</h1>
        <p className="mt-2 text-sm text-slate-400">
          Questions, feedback, or bug reports for {APP_CONFIG.name}? Reach the developer directly below.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-teal-500/30">
          <CardHeader>
            <h2 className="text-lg font-semibold text-white">Developer Contact</h2>
            <p className="text-xs text-slate-400">{DEVELOPER_CONFIG.role}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-base font-bold text-white">{DEVELOPER_CONFIG.name}</p>
            <a
              href={DEVELOPER_CONFIG.emailHref}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-navy-950 p-3.5 text-sm text-slate-200 hover:border-teal-400"
            >
              <Mail className="h-4 w-4 shrink-0 text-teal-400" />
              <span className="break-all">{DEVELOPER_CONFIG.email}</span>
            </a>
            <a
              href={DEVELOPER_CONFIG.mobileHref}
              className="flex items-center gap-3 rounded-xl border border-slate-800 bg-navy-950 p-3.5 text-sm text-slate-200 hover:border-teal-400"
            >
              <Phone className="h-4 w-4 shrink-0 text-teal-400" />
              <span>{DEVELOPER_CONFIG.mobile}</span>
            </a>
          </CardContent>
        </Card>

        <Card className="border-rose-500/25">
          <CardHeader>
            <div className="flex items-center gap-2 text-rose-400">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">Report Active Cyber Fraud</h2>
            </div>
            <p className="text-xs text-slate-400">
              If you have already lost money or shared OTP/bank credentials, contact official authorities immediately.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {APP_CONFIG.officialPortals.map((portal) => (
              <a
                key={portal.url}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl border border-slate-800 bg-navy-950 p-3.5 hover:border-teal-400"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-teal-300">
                  <span>{portal.name}</span>
                  <ExternalLink className="h-4 w-4" />
                </div>
                <p className="mt-1 text-xs text-slate-400">{portal.description}</p>
              </a>
            ))}
            <p className="text-xs text-amber-300">
              India Cyber Crime Helpline: Call <strong>1930</strong> immediately for financial fraud.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
