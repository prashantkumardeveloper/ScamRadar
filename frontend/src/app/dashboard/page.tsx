"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Bookmark,
  History,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Users,
  Link2,
  QrCode,
  IndianRupee,
  ScanText,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDateTime, formatScoreBadge } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";

interface DashboardSummary {
  total_scans: number;
  scam_detections: number;
  suspicious_detections: number;
  safe_detections: number;
  saved_reports_count: number;
  trusted_contacts_count: number;
  auto_save_history: boolean;
  verdict_distribution: Array<{ name: string; value: number }>;
  category_distribution: Array<{ category: string; count: number }>;
  recent_scans: Array<{
    id: string;
    scan_type: string;
    input_preview: string;
    risk_score: number;
    verdict: string;
    risk_category: string;
    is_saved_report: boolean;
    created_at: string;
  }>;
}

const PIE_COLORS = ["#10b981", "#f59e0b", "#f43f5e"];

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiRequest<DashboardSummary>("/api/v1/dashboard/summary")
      .then(setSummary)
      .catch((err) => setError(err.message));
  }, [user]);

  if (authLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-slate-400">Loading dashboard...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <ShieldCheck className="mx-auto h-10 w-10 text-teal-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">Sign In to View Your Dashboard</h1>
          <p className="mt-2 text-sm text-slate-400">
            Track your saved scan reports, risk distribution, Trusted Circle contacts, and privacy controls.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login"><Button variant="primary">Sign In</Button></Link>
            <Link href="/signup"><Button variant="outline">Create Account</Button></Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Security Dashboard — {user.full_name}
          </h1>
          <p className="text-sm text-slate-400">
            Auto-save scan history is currently{" "}
            <strong className={user.auto_save_history ? "text-teal-400" : "text-amber-300"}>
              {user.auto_save_history ? "ENABLED" : "OFF (Opt-in per scan)"}
            </strong>
            . Manage this in{" "}
            <Link href="/history" className="text-sky-400 underline">
              History &amp; Privacy Controls
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/analyze/message"><Button size="sm" variant="primary"><MessageSquareWarning className="h-4 w-4" />Message</Button></Link>
          <Link href="/analyze/url"><Button size="sm" variant="secondary"><Link2 className="h-4 w-4" />URL</Button></Link>
          <Link href="/analyze/upi"><Button size="sm" variant="secondary"><IndianRupee className="h-4 w-4" />UPI</Button></Link>
          <Link href="/analyze/qr"><Button size="sm" variant="secondary"><QrCode className="h-4 w-4" />QR</Button></Link>
          <Link href="/analyze/screenshot"><Button size="sm" variant="secondary"><ScanText className="h-4 w-4" />OCR</Button></Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Saved Scans</span>
                <History className="h-4 w-4 text-sky-400" />
              </div>
              <p className="mt-2 text-3xl font-bold text-white">{summary.total_scans}</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Likely Scams Flagged</span>
                <ShieldAlert className="h-4 w-4 text-rose-400" />
              </div>
              <p className="mt-2 text-3xl font-bold text-rose-400">{summary.scam_detections}</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Saved Reports</span>
                <Bookmark className="h-4 w-4 text-teal-400" />
              </div>
              <p className="mt-2 text-3xl font-bold text-teal-300">{summary.saved_reports_count}</p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Trusted Contacts</span>
                <Users className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-3xl font-bold text-white">{summary.trusted_contacts_count}</p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-white">Risk Verdict Distribution</h2>
              </CardHeader>
              <CardContent className="h-64">
                {summary.total_scans === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    No saved scans yet. Run a scan and click &ldquo;Save to History&rdquo;.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.verdict_distribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {summary.verdict_distribution.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-base font-semibold text-white">Top Risk Categories</h2>
              </CardHeader>
              <CardContent className="h-64">
                {summary.category_distribution.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Category chart will appear after you save scans.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.category_distribution}>
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2dd4bf" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="text-base font-semibold text-white">Recent Saved Analysis History</h2>
              <Link href="/history" className="text-xs font-medium text-teal-400 hover:underline">
                View all &amp; privacy controls
              </Link>
            </CardHeader>
            <CardContent>
              {summary.recent_scans.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  Your history is empty because ScamRadar only stores scans you opt in to save.
                </p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {summary.recent_scans.map((scan) => (
                    <div key={scan.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] uppercase text-slate-300">
                            {scan.scan_type}
                          </span>
                          <Badge className={formatScoreBadge(scan.verdict)}>
                            {scan.verdict} ({scan.risk_score})
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-sm text-slate-200">{scan.input_preview}</p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">
                        {formatDateTime(scan.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
