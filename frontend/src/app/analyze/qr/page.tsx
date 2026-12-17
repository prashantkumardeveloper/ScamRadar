"use client";

import React, { useState } from "react";
import jsQR from "jsqr";
import { Loader2, QrCode, ShieldOff, UploadCloud } from "lucide-react";
import { apiRequest, RiskAnalysisResponse } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";
import { RiskResultPanel } from "@/components/RiskResultPanel";

export default function QrScannerPage() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [localPreviewPayload, setLocalPreviewPayload] = useState<string | null>(null);
  const [saveToHistory, setSaveToHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RiskAnalysisResponse | null>(null);

  const decodeClientSide = (selected: File) => {
    const img = new Image();
    const url = URL.createObjectURL(selected);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        setLocalPreviewPayload(decoded ? decoded.data : null);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setResult(null);
    setError(null);
    setLocalPreviewPayload(null);
    if (selected) {
      decodeClientSide(selected);
    }
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("save_to_history", String(saveToHistory));

      const data = await apiRequest<RiskAnalysisResponse>("/api/v1/analyze/qr", {
        method: "POST",
        body: formData,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to decode QR code.");
    } finally {
      setLoading(false);
    }
  };

  const qrPayload = (result?.metadata?.qr_decoded_payload as string) || localPreviewPayload;
  const qrType = result?.metadata?.qr_payload_type as string | undefined;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-teal-400">
          <QrCode className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">QR Code Scanner</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Inspect QR Payloads Before Scanning With Any Payment App
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Reveals hidden URLs or UPI payment URIs safely. ScamRadar never opens decoded links or triggers payments automatically.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleScan} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-navy-950/70 p-8 text-center hover:border-teal-400 transition-colors">
              <UploadCloud className="h-9 w-9 text-teal-400" />
              <span className="mt-3 text-sm font-medium text-white">
                {file ? file.name : "Click to upload QR code image (PNG, JPG, WEBP)"}
              </span>
              <span className="mt-1 text-xs text-slate-400">Max size 8 MB</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {localPreviewPayload && (
              <div className="rounded-xl border border-slate-800 bg-navy-950 p-3 text-xs">
                <span className="font-semibold text-teal-400">Instant Local Preview: </span>
                <span className="font-mono text-slate-200 break-all">{localPreviewPayload}</span>
              </div>
            )}

            {user && (
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={saveToHistory}
                  onChange={(e) => setSaveToHistory(e.target.checked)}
                  className="accent-teal-400"
                />
                Save this QR scan to my private history
              </label>
            )}

            {error && (
              <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" disabled={!file || loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Decoding & Analyzing..." : "Decode & Analyze QR"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <>
          <Card className="border-sky-500/30">
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  Decoded QR Destination ({qrType?.toUpperCase() || "TEXT"})
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-300">
                  <ShieldOff className="h-3.5 w-3.5" />
                  Auto-execution blocked
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-slate-800 bg-navy-950 p-3.5 font-mono text-xs text-amber-200 break-all">
                {qrPayload}
              </div>
            </CardContent>
          </Card>

          <RiskResultPanel result={result} inputPreview={qrPayload || "QR Upload"} />
        </>
      )}
    </div>
  );
}
