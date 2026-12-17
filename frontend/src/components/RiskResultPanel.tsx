"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiRequest, RiskAnalysisResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatScoreBadge } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader } from "./ui/primitives";

interface TrustedContact {
  id: string;
  name: string;
  relationship_label: string;
  email: string;
}

interface RiskResultPanelProps {
  result: RiskAnalysisResponse;
  originalText?: string;
  inputPreview: string;
}

export function RiskResultPanel({ result, originalText, inputPreview }: RiskResultPanelProps) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(result.saved_scan_id ?? null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Trusted Circle modal state
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [contacts, setContacts] = useState<TrustedContact[]>([]);
  const [selectedContactId, setSelectedContactId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSavedId(result.saved_scan_id ?? null);
    setSaveMessage(null);
  }, [result]);

  const handleCopyReport = async () => {
    await navigator.clipboard.writeText(result.official_reporting.summary_template);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveReport = async () => {
    if (!user) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await apiRequest<{ id: string; message: string }>("/api/v1/history", {
        method: "POST",
        body: JSON.stringify({
          scan_type: result.scan_type,
          input_preview: inputPreview.slice(0, 480),
          risk_score: result.risk_score,
          verdict: result.verdict,
          risk_category: result.risk_category,
          detected_signals: result.detected_signals,
          explanation: result.explanation,
          recommended_actions: result.recommended_actions,
          analysis_limitations: result.analysis_limitations,
          is_saved_report: true,
        }),
      });
      setSavedId(res.id);
      setSaveMessage("Saved to your private reports.");
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : "Could not save report.");
    } finally {
      setSaving(false);
    }
  };

  const openTrustedModal = async () => {
    setShowAlertModal(true);
    setConfirmed(false);
    setAlertFeedback(null);
    if (user) {
      try {
        const list = await apiRequest<TrustedContact[]>("/api/v1/trusted-circle/contacts");
        setContacts(list);
        if (list.length > 0) setSelectedContactId(list[0].id);
      } catch {
        setContacts([]);
      }
    }
  };

  const handleSendTrustedAlert = async () => {
    if (!selectedContactId || !confirmed) return;
    setSendingAlert(true);
    setAlertFeedback(null);
    try {
      const res = await apiRequest<{ delivery_status: string }>("/api/v1/trusted-circle/alerts", {
        method: "POST",
        body: JSON.stringify({
          contact_id: selectedContactId,
          scan_type: result.scan_type,
          verdict: result.verdict,
          risk_score: result.risk_score,
          summary: result.official_reporting.summary_template,
          user_confirmed: true,
        }),
      });
      setAlertFeedback(
        res.delivery_status === "sent"
          ? "Alert email sent to your trusted contact."
          : "Alert recorded in your Trusted Circle log (configure SMTP on backend to send live emails)."
      );
    } catch (err) {
      setAlertFeedback(err instanceof Error ? err.message : "Failed to send alert.");
    } finally {
      setSendingAlert(false);
    }
  };

  const scoreColor =
    result.risk_score >= 65
      ? "from-rose-500 to-orange-500"
      : result.risk_score >= 30
      ? "from-amber-400 to-yellow-500"
      : "from-emerald-400 to-teal-500";

  const VerdictIcon =
    result.verdict === "Likely Scam"
      ? ShieldAlert
      : result.verdict === "Suspicious"
      ? AlertTriangle
      : ShieldCheck;

  // Render original text with non-overlapping highlighted spans
  const renderHighlightedText = () => {
    if (!originalText) return null;
    if (!result.highlighted_spans || result.highlighted_spans.length === 0) {
      return <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{originalText}</p>;
    }
    const sorted = [...result.highlighted_spans].sort((a, b) => a.start - b.start);
    const parts: React.ReactNode[] = [];
    let cursor = 0;

    sorted.forEach((span, idx) => {
      if (span.start < cursor || span.end > originalText.length) return;
      if (span.start > cursor) {
        parts.push(<span key={`t-${idx}`}>{originalText.slice(cursor, span.start)}</span>);
      }
      parts.push(
        <mark
          key={`m-${idx}`}
          title={span.reason}
          className="rounded bg-rose-500/25 px-1 py-0.5 text-rose-200 underline decoration-rose-400 decoration-wavy underline-offset-4"
        >
          {originalText.slice(span.start, span.end)}
        </mark>
      );
      cursor = span.end;
    });

    if (cursor < originalText.length) {
      parts.push(<span key="tail">{originalText.slice(cursor)}</span>);
    }
    return <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{parts}</p>;
  };

  return (
    <div className="space-y-5">
      {/* Top Score & Verdict Summary */}
      <Card className="border-slate-700/80">
        <CardContent className="pt-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${formatScoreBadge(
                  result.verdict
                )}`}
              >
                <VerdictIcon className="h-7 w-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge className={formatScoreBadge(result.verdict)}>{result.verdict}</Badge>
                  <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                    Category: {result.risk_category.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">{result.explanation}</p>
              </div>
            </div>

            <div className="min-w-[140px] rounded-2xl border border-slate-800 bg-navy-950 p-4 text-center">
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Risk Score
              </div>
              <div className="mt-1 text-3xl font-bold text-white">
                {result.risk_score}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${scoreColor} transition-all duration-500`}
                  style={{ width: `${result.risk_score}%` }}
                />
              </div>
            </div>
          </div>

          {/* User Action Toolbar */}
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-4">
            {user && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSaveReport}
                disabled={saving || Boolean(savedId)}
              >
                <BookmarkCheck className="h-4 w-4 text-teal-400" />
                {savedId ? "Saved to History" : saving ? "Saving..." : "Save to History"}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={openTrustedModal}>
              <Users className="h-4 w-4 text-sky-400" />
              Ask Trusted Circle
            </Button>
            {saveMessage && <span className="text-xs text-teal-400">{saveMessage}</span>}
          </div>
        </CardContent>
      </Card>

      {/* Highlighted Suspicious Phrases */}
      {originalText && (
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-white">
              Analyzed Content &amp; Highlighted Warning Phrases
            </h3>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-slate-800 bg-navy-950 p-4">
              {renderHighlightedText()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Signals & Recommendations */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-white">
              Detected Warning Signals ({result.detected_signals.length})
            </h3>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.detected_signals.length === 0 ? (
              <p className="text-sm text-slate-400">
                No specific scam rules triggered. Continue verifying through official channels.
              </p>
            ) : (
              result.detected_signals.map((sig, i) => (
                <div key={`${sig.code}-${i}`} className="rounded-xl border border-slate-800 bg-navy-950/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">{sig.label}</span>
                    <Badge
                      className={
                        sig.severity === "critical" || sig.severity === "high"
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                          : sig.severity === "medium"
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                          : "border-sky-500/40 bg-sky-500/15 text-sky-300"
                      }
                    >
                      {sig.severity}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{sig.description}</p>
                  {sig.matched_text && (
                    <p className="mt-1.5 truncate rounded bg-slate-900 px-2 py-1 font-mono text-[11px] text-amber-300">
                      Matched: {sig.matched_text}
                    </p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-white">Safety Recommendations</h3>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {result.recommended_actions.map((action, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {result.ml_insight && (
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-white">AI/ML Baseline Classifier</h3>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-slate-300">
                {result.ml_insight.ml_available ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span>Model: {result.ml_insight.model_name}</span>
                      <span className="font-semibold text-teal-300">
                        Scam Probability: {Math.round((result.ml_insight.scam_probability || 0) * 100)}%
                      </span>
                    </div>
                    {result.ml_insight.top_indicators.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {result.ml_insight.top_indicators.map((ind) => (
                          <span
                            key={ind.token}
                            className="rounded-md border border-slate-700 bg-navy-950 px-2 py-0.5 font-mono text-[11px] text-sky-300"
                          >
                            {ind.token} (+{ind.contribution.toFixed(2)})
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-amber-300">
                    ML model artifacts unavailable; limited rule-based inspection used.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Analysis Limitations & Official Reporting Assistance */}
      <Card className="border-sky-500/20">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Official Reporting Assistance &amp; Limitations
            </h3>
            <Button variant="outline" size="sm" onClick={handleCopyReport}>
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Copied!" : "Copy Report Summary"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-200">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold">{result.official_reporting.disclaimer}</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-200/80">
                  {result.analysis_limitations.map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-navy-950 p-3 font-mono text-xs text-slate-300">
            {result.official_reporting.summary_template}
          </pre>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.official_reporting.portals.map((portal) => (
              <a
                key={portal.url}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-navy-950/80 p-3.5 hover:border-teal-500/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-teal-300">
                  <span>{portal.name}</span>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                </div>
                <p className="mt-1 text-xs text-slate-400">{portal.description}</p>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Trusted Circle Confirmation Modal */}
      {showAlertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md border-slate-700">
            <CardHeader>
              <h3 className="text-base font-bold text-white">Ask Trusted Circle for Second Opinion</h3>
              <p className="text-xs text-slate-400">
                Alerts are sent only after your explicit confirmation. No private data is shared automatically.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {!user ? (
                <p className="text-sm text-amber-300">
                  Please log in to manage and notify your Trusted Circle contacts.
                </p>
              ) : contacts.length === 0 ? (
                <p className="text-sm text-slate-300">
                  You haven&apos;t added any trusted contacts yet. Visit the{" "}
                  <a href="/trusted-circle" className="text-teal-400 underline">
                    Trusted Circle page
                  </a>{" "}
                  to add one.
                </p>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Select Trusted Contact
                    </label>
                    <select
                      value={selectedContactId}
                      onChange={(e) => setSelectedContactId(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                    >
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.relationship_label}) — {c.email}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-start gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      className="mt-0.5 accent-teal-400"
                    />
                    <span>
                      I confirm I want to share this scan summary ({result.verdict}, {result.risk_score}/100)
                      with the selected contact.
                    </span>
                  </label>
                  {alertFeedback && <p className="text-xs text-teal-400">{alertFeedback}</p>}
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => setShowAlertModal(false)}>
                  Close
                </Button>
                {user && contacts.length > 0 && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!confirmed || sendingAlert}
                    onClick={handleSendTrustedAlert}
                  >
                    {sendingAlert ? "Sending..." : "Confirm & Send Alert"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
