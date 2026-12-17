"use client";

import React, { useEffect, useState } from "react";
import { Cpu, Mail, Phone, ShieldCheck } from "lucide-react";
import { APP_CONFIG, DEVELOPER_CONFIG } from "@/config/developer";
import { apiRequest } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/primitives";

interface MlMetricsResponse {
  ml_available: boolean;
  metrics?: {
    model_type?: string;
    dataset?: { total_samples: number; scam_samples: number; legitimate_samples: number };
    holdout_metrics?: {
      accuracy: number;
      precision: number;
      recall: number;
      f1_score: number;
      roc_auc: number;
    };
    cross_validation_5fold?: { mean_f1: number; std_f1: number };
  };
}

export default function AboutPage() {
  const [mlInfo, setMlInfo] = useState<MlMetricsResponse | null>(null);

  useEffect(() => {
    apiRequest<MlMetricsResponse>("/api/v1/ml/metrics")
      .then(setMlInfo)
      .catch(() => setMlInfo(null));
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-white">About {APP_CONFIG.name}</h1>
        <p className="mt-2 text-base text-teal-400">{APP_CONFIG.tagline}</p>
        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {APP_CONFIG.name} is an open-architecture, AI-powered scam screening platform built to protect
          senior citizens, students, first-time digital payment users, families, and small business owners
          from online fraud across SMS, WhatsApp, emails, suspicious links, UPI requests, and QR codes.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-400">
              <Cpu className="h-5 w-5" />
              <h2 className="text-base font-semibold text-white">AI/ML &amp; Scoring Transparency</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              ScamRadar pairs a trained multilingual (English, Hindi, Hinglish) TF-IDF + Logistic Regression
              classifier with deterministic security rules, SSRF-protected URL checks, and UPI URI parsing.
            </p>
            {mlInfo?.ml_available && mlInfo.metrics?.holdout_metrics ? (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-navy-950 p-3">
                <div>Accuracy: <strong className="text-white">{(mlInfo.metrics.holdout_metrics.accuracy * 100).toFixed(1)}%</strong></div>
                <div>Precision: <strong className="text-white">{(mlInfo.metrics.holdout_metrics.precision * 100).toFixed(1)}%</strong></div>
                <div>Recall: <strong className="text-white">{(mlInfo.metrics.holdout_metrics.recall * 100).toFixed(1)}%</strong></div>
                <div>F1-Score: <strong className="text-teal-300">{(mlInfo.metrics.holdout_metrics.f1_score * 100).toFixed(1)}%</strong></div>
                <div className="col-span-2 text-slate-400">
                  Evaluated on {mlInfo.metrics.dataset?.total_samples} curated multilingual messages
                  (5-Fold CV F1: {((mlInfo.metrics.cross_validation_5fold?.mean_f1 || 0) * 100).toFixed(1)}%).
                </div>
              </div>
            ) : (
              <p className="text-slate-400">
                Connect backend API to inspect live model evaluation metrics.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-teal-500/25">
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-400">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-semibold text-white">Developer Details</h2>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-300">
            <p className="text-lg font-bold text-white">{DEVELOPER_CONFIG.name}</p>
            <p className="text-xs text-sky-300">{DEVELOPER_CONFIG.role}</p>
            <p className="text-xs leading-relaxed text-slate-300">{DEVELOPER_CONFIG.bio}</p>
            <div className="space-y-2 pt-2 text-xs">
              <a href={DEVELOPER_CONFIG.emailHref} className="flex items-center gap-2 text-teal-300 hover:underline">
                <Mail className="h-4 w-4" />
                {DEVELOPER_CONFIG.email}
              </a>
              <a href={DEVELOPER_CONFIG.mobileHref} className="flex items-center gap-2 text-teal-300 hover:underline">
                <Phone className="h-4 w-4" />
                {DEVELOPER_CONFIG.mobile}
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
