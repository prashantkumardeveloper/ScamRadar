export type VerdictType = "Safe" | "Suspicious" | "Likely Scam";
export type SeverityType = "low" | "medium" | "high" | "critical" | "info";

export interface DetectedSignal {
  code: string;
  label: string;
  severity: SeverityType;
  description: string;
  matched_text?: string | null;
  weight: number;
}

export interface HighlightedSpan {
  start: number;
  end: number;
  text: string;
  reason: string;
  severity: SeverityType;
}

export interface RiskAnalysisResponse {
  scan_type: "message" | "url" | "upi" | "qr" | "screenshot";
  risk_score: number;
  verdict: VerdictType;
  risk_category: string;
  detected_signals: DetectedSignal[];
  highlighted_spans: HighlightedSpan[];
  explanation: string;
  recommended_actions: string[];
  analysis_limitations: string[];
  ml_insight?: {
    ml_available: boolean;
    scam_probability?: number | null;
    model_name?: string | null;
    top_indicators: Array<{ token: string; contribution: number }>;
  } | null;
  metadata: Record<string, unknown>;
  official_reporting: {
    disclaimer: string;
    summary_template: string;
    portals: Array<{ name: string; url: string; description: string }>;
  };
  saved_scan_id?: string | null;
  analyzed_at: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  preferred_language: string;
  auto_save_history: boolean;
  created_at: string;
}

const TOKEN_KEY = "scamradar_access_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export function getApiBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL environment variable is not configured.");
  }
  return base.replace(/\/$/, "");
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const authToken = token !== undefined ? token : getStoredToken();
  const isFormData = typeof FormData !== "undefined" && rest.body instanceof FormData;

  const mergedHeaders: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...((headers as Record<string, string>) || {}),
  };
  if (authToken) {
    mergedHeaders.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || errBody.message || detail;
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}
