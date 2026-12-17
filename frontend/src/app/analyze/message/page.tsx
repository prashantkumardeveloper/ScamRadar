"use client";

import React, { useState } from "react";
import { Loader2, MessageSquareWarning, Sparkles } from "lucide-react";
import { apiRequest, RiskAnalysisResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { RiskResultPanel } from "@/components/RiskResultPanel";

const DEMO_SAMPLES = [
  {
    label: "Fake KYC (English)",
    channel: "sms" as const,
    text: "URGENT: Your SBI YONO account will be blocked today. Complete PAN KYC immediately at http://sbi-kyc-update.xyz/verify or call 9876543210.",
  },
  {
    label: "UPI Cashback (Hinglish)",
    channel: "whatsapp" as const,
    text: "Aapko PhonePe par Rs 2,499 ka cashback mila hai! Cashback bank mein lene ke liye request accept karke apna UPI PIN daalein.",
  },
  {
    label: "Electricity Scam (Hindi)",
    channel: "sms" as const,
    text: "बिजली विभाग सूचना: आपका पिछला बिजली बिल अपडेट नहीं हुआ है। आज रात 9:30 बजे आपकी बिजली काट दी जाएगी। तुरंत 9876543210 पर कॉल करें।",
  },
  {
    label: "Legitimate Bank Alert",
    channel: "sms" as const,
    text: "HDFC Bank: Never share your OTP, ATM PIN, or CVV with anyone. Bank never asks for confidential details over call or SMS.",
  },
];

export default function MessageAnalyzerPage() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState<"sms" | "whatsapp" | "email" | "payment_alert" | "other">("sms");
  const [saveToHistory, setSaveToHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RiskAnalysisResponse | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<RiskAnalysisResponse>("/api/v1/analyze/message", {
        method: "POST",
        body: JSON.stringify({
          message,
          channel,
          save_to_history: saveToHistory,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-teal-400">
          <MessageSquareWarning className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">Smart Message Analyzer</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Analyze SMS, WhatsApp, Email &amp; Payment Messages
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Supports English, Hindi (हिन्दी), and Hinglish. Highlights suspicious phrases and combines ML + rule checks.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-teal-400" />
              Try Demo Samples:
            </span>
            {DEMO_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setMessage(sample.text);
                  setChannel(sample.channel);
                }}
                className="rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1 text-xs text-slate-200 hover:border-teal-400 transition-colors"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label htmlFor="channel" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Message Channel
                </label>
                <select
                  id="channel"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as typeof channel)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-sm text-white"
                >
                  <option value="sms">SMS</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="payment_alert">Payment Message</option>
                  <option value="other">Other</option>
                </select>
              </div>
              {user && (
                <div className="flex items-end pb-2 sm:col-span-2">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={saveToHistory}
                      onChange={(e) => setSaveToHistory(e.target.checked)}
                      className="accent-teal-400"
                    />
                    Save this scan to my private history
                  </label>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="message-input" className="mb-1.5 block text-xs font-medium text-slate-300">
                Paste Suspicious Message
              </label>
              <textarea
                id="message-input"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Paste any suspicious SMS, WhatsApp forward, KYC threat, or payment request here..."
                className="w-full rounded-xl border border-slate-700 bg-navy-950 p-3.5 text-sm text-white focus:border-teal-400 focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={loading || message.trim().length < 3}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Analyzing Message..." : "Analyze Message"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && <RiskResultPanel result={result} originalText={message} inputPreview={message} />}
    </div>
  );
}
