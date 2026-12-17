"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Filter, PlusCircle, Radar, Search, ShieldAlert } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatDateTime, formatScoreBadge } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";

interface ScamTemplate {
  id: string;
  title: string;
  anonymized_text: string;
  category: string;
  language: string;
  verdict: string;
  risk_score: number;
  warning_signals: string[];
  report_count: number;
  is_demo: boolean;
  last_reported_at: string;
}

interface IntelligenceSummary {
  total_templates: number;
  total_reports: number;
  categories: Array<{ category: string; count: number }>;
  top_warning_signals: Array<{ signal: string; count: number }>;
  templates: ScamTemplate[];
}

export default function ScamIntelligencePage() {
  const [data, setData] = useState<IntelligenceSummary | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [error, setError] = useState<string | null>(null);

  // Anonymized community submission form
  const [showReportForm, setShowReportForm] = useState(false);
  const [repTitle, setRepTitle] = useState("");
  const [repText, setRepText] = useState("");
  const [repCat, setRepCat] = useState("phishing");
  const [repLang, setRepLang] = useState("en");
  const [repConsent, setRepConsent] = useState(false);
  const [repStatus, setRepStatus] = useState<string | null>(null);

  const fetchIntelligence = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category !== "all") params.set("category", category);
    if (language !== "all") params.set("language", language);

    try {
      const res = await apiRequest<IntelligenceSummary>(`/api/v1/intelligence?${params.toString()}`);
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load scam intelligence.");
    }
  }, [search, category, language]);

  useEffect(() => {
    fetchIntelligence();
  }, [fetchIntelligence]);

  const handleCommunitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepStatus(null);
    try {
      await apiRequest("/api/v1/intelligence/report", {
        method: "POST",
        body: JSON.stringify({
          title: repTitle,
          raw_text: repText,
          category: repCat,
          language: repLang,
          consent_to_anonymized_publish: repConsent,
        }),
      });
      setRepTitle("");
      setRepText("");
      setRepConsent(false);
      setShowReportForm(false);
      setRepStatus("Anonymized pattern submitted (phone numbers, emails, UPI IDs, and URLs scrubbed).");
      await fetchIntelligence();
    } catch (err) {
      setRepStatus(err instanceof Error ? err.message : "Submission failed.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-teal-400">
            <Radar className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Scam Intelligence Dashboard</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Anonymized Scam Pattern Trends &amp; Community Feed
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Duplicate patterns are automatically grouped and personal identifiers (phones, UPI IDs, emails, URLs) are redacted.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowReportForm(!showReportForm)}>
          <PlusCircle className="h-4 w-4" />
          Report Anonymized Pattern
        </Button>
      </div>

      {repStatus && (
        <div className="rounded-xl border border-teal-500/40 bg-teal-500/10 p-3 text-xs text-teal-300">
          {repStatus}
        </div>
      )}

      {showReportForm && (
        <Card className="border-teal-500/30">
          <CardHeader>
            <h2 className="text-base font-semibold text-white">Submit Anonymized Scam Template</h2>
            <p className="text-xs text-slate-400">
              ScamRadar automatically scrubs phone numbers, emails, UPI IDs, and URLs before storing.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCommunitySubmit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  minLength={4}
                  value={repTitle}
                  onChange={(e) => setRepTitle(e.target.value)}
                  placeholder="Short descriptive title"
                  className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                />
                <select
                  value={repCat}
                  onChange={(e) => setRepCat(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                >
                  <option value="fake_kyc">Fake KYC</option>
                  <option value="upi_collect_scam">UPI Collect Scam</option>
                  <option value="phishing">Phishing</option>
                  <option value="impersonation">Impersonation</option>
                  <option value="lottery_scam">Lottery Scam</option>
                  <option value="job_scam">Job Scam</option>
                </select>
                <select
                  value={repLang}
                  onChange={(e) => setRepLang(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                >
                  <option value="en">English</option>
                  <option value="hinglish">Hinglish</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
              <textarea
                required
                minLength={10}
                rows={3}
                value={repText}
                onChange={(e) => setRepText(e.target.value)}
                placeholder="Paste scam message text (PII will be automatically redacted)..."
                className="w-full rounded-xl border border-slate-700 bg-navy-950 p-3 text-sm text-white"
              />
              <label className="flex items-start gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={repConsent}
                  onChange={(e) => setRepConsent(e.target.checked)}
                  className="mt-0.5 accent-teal-400"
                />
                <span>
                  I confirm this text contains no private personal secrets I wish to keep confidential and consent to anonymized publishing.
                </span>
              </label>
              <Button type="submit" variant="primary" size="sm" disabled={!repConsent}>
                Scrub PII &amp; Publish Pattern
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-white">Scam Category Breakdown</h2>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.categories}>
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-white">Most Frequently Detected Warning Signals</h2>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.top_warning_signals.map((sig) => (
                  <div key={sig.signal} className="flex items-center justify-between rounded-xl border border-slate-800 bg-navy-950 px-3.5 py-2 text-xs">
                    <span className="flex items-center gap-2 text-slate-200">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                      {sig.signal}
                    </span>
                    <span className="font-mono font-semibold text-teal-400">{sig.count} hits</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Search & Filters */}
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search anonymized scam templates..."
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 py-2 pl-9 pr-3 text-sm text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                >
                  <option value="all">All Categories</option>
                  <option value="fake_kyc">Fake KYC</option>
                  <option value="upi_collect_scam">UPI Collect Scam</option>
                  <option value="impersonation">Impersonation</option>
                  <option value="job_scam">Job Scam</option>
                  <option value="phishing">Phishing</option>
                  <option value="lottery_scam">Lottery Scam</option>
                </select>
              </div>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
              >
                <option value="all">All Languages</option>
                <option value="en">English</option>
                <option value="hinglish">Hinglish</option>
                <option value="hi">Hindi</option>
              </select>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {data.templates.map((tpl) => (
              <Card key={tpl.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge className={formatScoreBadge(tpl.verdict)}>
                      {tpl.verdict} • {tpl.risk_score}/100
                    </Badge>
                    {tpl.is_demo ? (
                      <Badge className="border-sky-500/40 bg-sky-500/10 text-sky-300">Demo Pattern</Badge>
                    ) : (
                      <Badge className="border-teal-500/40 bg-teal-500/10 text-teal-300">Community</Badge>
                    )}
                  </div>
                  <span className="text-xs font-medium text-slate-400">
                    {tpl.report_count} grouped reports
                  </span>
                </div>
                <h3 className="mt-3 text-base font-semibold text-white">{tpl.title}</h3>
                <p className="mt-2 rounded-xl border border-slate-800 bg-navy-950 p-3 text-xs leading-relaxed text-slate-300">
                  {tpl.anonymized_text}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Category: {tpl.category} • Lang: {tpl.language.toUpperCase()}</span>
                  <span>Updated {formatDateTime(tpl.last_reported_at)}</span>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
