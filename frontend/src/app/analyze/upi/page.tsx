"use client";

import React, { useState } from "react";
import { AlertCircle, IndianRupee, Loader2 } from "lucide-react";
import { apiRequest, RiskAnalysisResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { RiskResultPanel } from "@/components/RiskResultPanel";

const UPI_SAMPLES = [
  {
    label: "Suspicious Prize UPI URI",
    text: "upi://pay?pa=winnerprize@ybl&pn=AmazonRefund&am=4999&cu=INR&tn=Claim%20Cashback",
    expected: "Ramesh Kirana Store",
    hint: "collect" as const,
  },
  {
    label: "PIN-to-Receive Collect Scam",
    text: "Accept the PhonePe collect request of Rs 2,500 from olxadvance@okaxis and enter your UPI PIN to receive payment.",
    expected: "",
    hint: "collect" as const,
  },
];

export default function UpiAnalyzerPage() {
  const { user } = useAuth();
  const [inputText, setInputText] = useState("");
  const [expectedPayee, setExpectedPayee] = useState("");
  const [requestHint, setRequestHint] = useState<"unknown" | "pay" | "collect">("unknown");
  const [saveToHistory, setSaveToHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RiskAnalysisResponse | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<RiskAnalysisResponse>("/api/v1/analyze/upi", {
        method: "POST",
        body: JSON.stringify({
          input_text: inputText,
          expected_payee_name: expectedPayee.trim() || null,
          request_type_hint: requestHint,
          save_to_history: saveToHistory,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "UPI analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const meta = (result?.metadata || {}) as {
    payee_vpa?: string;
    payee_name?: string;
    amount?: string;
    transaction_note?: string;
    detected_flow?: string;
    pay_vs_collect_guide?: string;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-teal-400">
          <IndianRupee className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">UPI Payment Request Checker</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Verify UPI Links, Collect Requests &amp; Payee Details
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Golden rule: Entering your UPI PIN <strong>ALWAYS sends money</strong>—you never need a PIN to receive money.
        </p>
      </div>

      {/* Pay vs Collect Education Box */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-teal-500/25 p-4">
          <h2 className="text-sm font-semibold text-teal-300">PAY Request (Outgoing)</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            You scan a merchant QR or tap Pay to intentionally send money from your bank account.
          </p>
        </Card>
        <Card className="border-rose-500/25 p-4">
          <h2 className="text-sm font-semibold text-rose-300">COLLECT Request (Common Scam Vector)</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Someone else triggers a payment request to your UPI ID. If they claim &ldquo;enter PIN to receive refund/cashback&rdquo;, it is a scam!
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Demo Samples:</span>
            {UPI_SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setInputText(s.text);
                  setExpectedPayee(s.expected);
                  setRequestHint(s.hint);
                }}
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
              <label htmlFor="upi-input" className="mb-1.5 block text-xs font-medium text-slate-300">
                Paste upi://pay URI, UPI ID, or Payment Request Message
              </label>
              <textarea
                id="upi-input"
                rows={4}
                required
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="upi://pay?pa=example@ybl&pn=Name&am=500 or paste the payment message..."
                className="w-full rounded-xl border border-slate-700 bg-navy-950 p-3.5 text-sm text-white focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="expected-payee" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Expected Payee / Shop Name (Optional mismatch check)
                </label>
                <input
                  id="expected-payee"
                  type="text"
                  value={expectedPayee}
                  onChange={(e) => setExpectedPayee(e.target.value)}
                  placeholder="e.g. Sharma Medical Store"
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="request-hint" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Request Type
                </label>
                <select
                  id="request-hint"
                  value={requestHint}
                  onChange={(e) => setRequestHint(e.target.value as typeof requestHint)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="unknown">Auto-Detect</option>
                  <option value="collect">Collect Request (Received Prompt)</option>
                  <option value="pay">Pay Link / Intent</option>
                </select>
              </div>
            </div>

            {user && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={saveToHistory}
                  onChange={(e) => setSaveToHistory(e.target.checked)}
                  className="accent-teal-400"
                />
                Save this UPI check to my private history
              </label>
            )}

            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Checking UPI Request..." : "Check UPI Request"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <>
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Extracted UPI Parameters (Unverified)</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-xl border border-slate-800 bg-navy-950 p-3">
                  <span className="text-slate-400">Payee VPA</span>
                  <p className="mt-1 font-mono text-white break-all">{meta.payee_vpa || "Not found"}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-navy-950 p-3">
                  <span className="text-slate-400">Payee Name</span>
                  <p className="mt-1 text-white">{meta.payee_name || "Not provided"}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-navy-950 p-3">
                  <span className="text-slate-400">Amount</span>
                  <p className="mt-1 text-white">{meta.amount ? `INR ${meta.amount}` : "Unspecified"}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-navy-950 p-3">
                  <span className="text-slate-400">Transaction Note</span>
                  <p className="mt-1 text-white">{meta.transaction_note || "None"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>
                  ScamRadar does NOT verify payee identity with NPCI. Always confirm the official banking name inside your UPI app.
                </span>
              </div>
            </CardContent>
          </Card>

          <RiskResultPanel result={result} originalText={inputText} inputPreview={inputText} />
        </>
      )}
    </div>
  );
}
