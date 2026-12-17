import React from "react";
import { Lock } from "lucide-react";
import { APP_CONFIG, DEVELOPER_CONFIG } from "@/config/developer";
import { Card, CardContent } from "@/components/ui/primitives";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center gap-2 text-teal-400">
        <Lock className="h-5 w-5" />
        <span className="text-xs font-semibold uppercase tracking-wider">Privacy Policy</span>
      </div>
      <h1 className="text-3xl font-bold text-white">{APP_CONFIG.name} Privacy &amp; Data Protection</h1>

      <Card className="p-6">
        <CardContent className="space-y-5 p-0 text-sm leading-relaxed text-slate-300">
          <section>
            <h2 className="text-base font-semibold text-white">1. Opt-In Scan Storage</h2>
            <p className="mt-1">
              ScamRadar analyzes submitted messages, URLs, UPI links, QR codes, and screenshots in memory.
              Your scan history is NOT saved to our database unless you are signed in and explicitly save a
              report or enable auto-save in your privacy settings.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-white">2. PII Redaction in Community Intelligence</h2>
            <p className="mt-1">
              Before any pattern is added to the Scam Intelligence feed (only after explicit user consent),
              ScamRadar scrubs phone numbers, email addresses, UPI IDs, long account/card numbers, and URLs.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-white">3. Trusted Circle Consent</h2>
            <p className="mt-1">
              Second-opinion alerts are never triggered automatically. They require an explicit confirmation
              checkbox before any email or log entry is created for a trusted contact.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-white">4. User Control &amp; Account Deletion</h2>
            <p className="mt-1">
              You can export your saved scan history as JSON, clear individual or all scan records, or
              permanently delete your account at any time from the History &amp; Privacy page.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-white">5. Contact</h2>
            <p className="mt-1">
              For privacy inquiries, contact {DEVELOPER_CONFIG.name} at{" "}
              <a href={DEVELOPER_CONFIG.emailHref} className="text-teal-400 underline">
                {DEVELOPER_CONFIG.email}
              </a>
              .
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
