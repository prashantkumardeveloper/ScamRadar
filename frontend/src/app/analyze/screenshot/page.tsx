"use client";

import React, { useState } from "react";
import { createWorker } from "tesseract.js";
import { Loader2, ScanText, UploadCloud } from "lucide-react";
import { apiRequest, RiskAnalysisResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { RiskResultPanel } from "@/components/RiskResultPanel";

interface ScreenshotApiResponse {
  ocr_available: boolean;
  extracted_text: string;
  error: string | null;
  analysis: RiskAnalysisResponse | null;
}

export default function ScreenshotAnalyzerPage() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState("");
  const [ocrSource, setOcrSource] = useState<string | null>(null);
  const [saveToHistory, setSaveToHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RiskAnalysisResponse | null>(null);

  const handleScreenshotAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    setStatusMsg("Running screenshot OCR...");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("save_to_history", String(saveToHistory));

      const serverRes = await apiRequest<ScreenshotApiResponse>("/api/v1/analyze/screenshot", {
        method: "POST",
        body: formData,
      });

      if (serverRes.ocr_available && serverRes.analysis) {
        setExtractedText(serverRes.extracted_text);
        setOcrSource("Server Tesseract OCR");
        setResult(serverRes.analysis);
        setStatusMsg(null);
        return;
      }

      // Fallback to in-browser Tesseract.js OCR when server Tesseract binary isn't installed
      setStatusMsg("Running browser-side OCR (tesseract.js)...");
      const worker = await createWorker("eng");
      const {
        data: { text },
      } = await worker.recognize(file);
      await worker.terminate();

      const cleaned = text.trim();
      setExtractedText(cleaned);
      setOcrSource("Browser Tesseract.js OCR");

      if (cleaned.length < 3) {
        setError("Could not detect readable text in this screenshot. Try a sharper image or type the text below.");
        setStatusMsg(null);
        return;
      }

      setStatusMsg("Analyzing extracted text...");
      const msgRes = await apiRequest<RiskAnalysisResponse>("/api/v1/analyze/message", {
        method: "POST",
        body: JSON.stringify({
          message: cleaned,
          channel: "other",
          save_to_history: saveToHistory,
        }),
      });
      msgRes.scan_type = "screenshot";
      setResult(msgRes);
      setStatusMsg(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Screenshot analysis failed.");
      setStatusMsg(null);
    } finally {
      setLoading(false);
    }
  };

  const handleReanalyzeEdited = async () => {
    if (extractedText.trim().length < 3) return;
    setLoading(true);
    setError(null);
    try {
      const msgRes = await apiRequest<RiskAnalysisResponse>("/api/v1/analyze/message", {
        method: "POST",
        body: JSON.stringify({
          message: extractedText,
          channel: "other",
          save_to_history: saveToHistory,
        }),
      });
      msgRes.scan_type = "screenshot";
      setResult(msgRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Re-analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-teal-400">
          <ScanText className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">Screenshot Analyzer</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Extract Text From Screenshots via OCR &amp; Detect Scams
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload screenshots of WhatsApp chats, SMS alerts, or payment prompts. Extracts text and runs full risk analysis.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleScreenshotAnalyze} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-navy-950/70 p-8 text-center hover:border-teal-400 transition-colors">
              <UploadCloud className="h-9 w-9 text-teal-400" />
              <span className="mt-3 text-sm font-medium text-white">
                {file ? file.name : "Upload suspicious message screenshot (PNG, JPG, WEBP)"}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>

            {user && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={saveToHistory}
                  onChange={(e) => setSaveToHistory(e.target.checked)}
                  className="accent-teal-400"
                />
                Save this screenshot analysis to my private history
              </label>
            )}

            {statusMsg && <p className="text-xs text-teal-300">{statusMsg}</p>}
            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={!file || loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Extracting & Analyzing..." : "Extract Text & Analyze"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {extractedText && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Extracted OCR Text {ocrSource ? `(${ocrSource})` : ""}
            </h2>
            <Button variant="secondary" size="sm" onClick={handleReanalyzeEdited} disabled={loading}>
              Re-analyze Edited Text
            </Button>
          </CardHeader>
          <CardContent>
            <textarea
              rows={4}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-navy-950 p-3 text-sm text-slate-200"
            />
          </CardContent>
        </Card>
      )}

      {result && (
        <RiskResultPanel result={result} originalText={extractedText} inputPreview={extractedText} />
      )}
    </div>
  );
}
