"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, History, Shield, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDateTime, formatScoreBadge } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";

interface ScanRecord {
  id: string;
  scan_type: string;
  input_preview: string;
  risk_score: number;
  verdict: string;
  risk_category: string;
  explanation: string;
  is_saved_report: boolean;
  report_notes: string | null;
  created_at: string;
}

export default function HistoryPage() {
  const { user, loading: authLoading, refreshProfile, logout } = useAuth();
  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [verdictFilter, setVerdictFilter] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    const params = new URLSearchParams();
    if (savedOnly) params.set("saved_only", "true");
    if (verdictFilter) params.set("verdict", verdictFilter);
    const data = await apiRequest<ScanRecord[]>(`/api/v1/history?${params.toString()}`);
    setRecords(data);
  }, [user, savedOnly, verdictFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const toggleAutoSave = async () => {
    if (!user) return;
    await apiRequest("/api/v1/auth/me", {
      method: "PATCH",
      body: JSON.stringify({ auto_save_history: !user.auto_save_history }),
    });
    await refreshProfile();
    setStatusMsg("Privacy preference updated.");
  };

  const handleDeleteOne = async (id: string) => {
    await apiRequest(`/api/v1/history/${id}`, { method: "DELETE" });
    await loadHistory();
  };

  const handleClearAll = async () => {
    if (!window.confirm("Delete all saved scan history permanently?")) return;
    await apiRequest("/api/v1/history", { method: "DELETE" });
    await loadHistory();
    setStatusMsg("All saved scan history cleared.");
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scamradar-scan-history.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Permanently delete your ScamRadar account and all saved data?")) return;
    await apiRequest("/api/v1/auth/me", { method: "DELETE" });
    logout();
  };

  if (authLoading) return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-400">Loading...</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <History className="mx-auto h-10 w-10 text-teal-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">Scan History &amp; Privacy Controls</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to view saved reports and manage your opt-in history preferences.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login"><Button variant="primary">Sign In</Button></Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Scan History &amp; Privacy Controls</h1>
        <p className="text-sm text-slate-400">
          You have complete control over what ScamRadar stores.
        </p>
      </div>

      <Card className="border-teal-500/25">
        <CardHeader>
          <div className="flex items-center gap-2 text-teal-400">
            <Shield className="h-4 w-4" />
            <h2 className="text-sm font-semibold text-white">Account Privacy &amp; Data Controls</h2>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-300">
            <p>
              Auto-save scan history:{" "}
              <strong className={user.auto_save_history ? "text-teal-300" : "text-amber-300"}>
                {user.auto_save_history ? "Enabled" : "Disabled (Default — Opt-in only)"}
              </strong>
            </p>
            {statusMsg && <p className="mt-1 text-teal-400">{statusMsg}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={toggleAutoSave}>
              {user.auto_save_history ? "Disable Auto-Save" : "Enable Auto-Save"}
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportJson} disabled={records.length === 0}>
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </Button>
            <Button variant="outline" size="sm" onClick={handleClearAll} disabled={records.length === 0}>
              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
              Clear History
            </Button>
            <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={savedOnly}
            onChange={(e) => setSavedOnly(e.target.checked)}
            className="accent-teal-400"
          />
          Show Saved Reports Only
        </label>
        <select
          value={verdictFilter}
          onChange={(e) => setVerdictFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-1.5 text-xs text-white"
        >
          <option value="">All Verdicts</option>
          <option value="Likely Scam">Likely Scam</option>
          <option value="Suspicious">Suspicious</option>
          <option value="Safe">Safe</option>
        </select>
      </div>

      <div className="space-y-3">
        {records.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-400">
            No saved scan records found.
          </Card>
        ) : (
          records.map((rec) => (
            <Card key={rec.id} className="p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] uppercase text-slate-300">
                      {rec.scan_type}
                    </span>
                    <Badge className={formatScoreBadge(rec.verdict)}>
                      {rec.verdict} ({rec.risk_score}/100)
                    </Badge>
                    {rec.is_saved_report && (
                      <Badge className="border-teal-500/40 bg-teal-500/10 text-teal-300">Saved Report</Badge>
                    )}
                    <span className="text-xs text-slate-400">{formatDateTime(rec.created_at)}</span>
                  </div>
                  <p className="text-sm font-medium text-white break-words">{rec.input_preview}</p>
                  <p className="text-xs text-slate-400">{rec.explanation}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleDeleteOne(rec.id)} title="Delete record">
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
