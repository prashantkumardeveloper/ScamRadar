import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatScoreBadge(verdict: string) {
  if (verdict === "Likely Scam") {
    return "bg-rose-500/15 text-rose-400 border-rose-500/40";
  }
  if (verdict === "Suspicious") {
    return "bg-amber-500/15 text-amber-400 border-amber-500/40";
  }
  return "bg-emerald-500/15 text-emerald-400 border-emerald-500/40";
}

export function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}
