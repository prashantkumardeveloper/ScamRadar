"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldAlert,
  Menu,
  X,
  MessageSquareWarning,
  Link2,
  IndianRupee,
  QrCode,
  ScanText,
  Radar,
  Users,
  LayoutDashboard,
  LogOut,
  History,
} from "lucide-react";
import { APP_CONFIG } from "@/config/developer";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Button } from "./ui/primitives";

const ANALYZER_LINKS = [
  { href: "/analyze/message", label: "Message", icon: MessageSquareWarning },
  { href: "/analyze/url", label: "URL", icon: Link2 },
  { href: "/analyze/upi", label: "UPI", icon: IndianRupee },
  { href: "/analyze/qr", label: "QR Scan", icon: QrCode },
  { href: "/analyze/screenshot", label: "Screenshot", icon: ScanText },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-navy-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-sky-500 text-slate-950 shadow-md shadow-teal-500/20">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white group-hover:text-teal-300 transition-colors">
              {APP_CONFIG.name}
            </span>
            <p className="hidden text-[10px] font-medium uppercase tracking-wider text-teal-400 sm:block">
              AI Fraud Shield
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
          {ANALYZER_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/intelligence"
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              pathname === "/intelligence"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
            )}
          >
            <Radar className="h-4 w-4" />
            Intelligence
          </Link>
          <Link
            href="/trusted-circle"
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              pathname === "/trusted-circle"
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30"
                : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
            )}
          >
            <Users className="h-4 w-4" />
            Trusted Circle
          </Link>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link href="/history">
                <Button variant="ghost" size="sm">
                  <History className="h-4 w-4" />
                  History
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="secondary" size="sm">
                  <LayoutDashboard className="h-4 w-4 text-teal-400" />
                  Dashboard
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={logout} title="Logout">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">Login</Button>
              </Link>
              <Link href="/signup">
                <Button variant="primary" size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-navy-950 px-4 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {ANALYZER_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-navy-900 px-3 py-2.5 text-sm text-slate-200"
                >
                  <Icon className="h-4 w-4 text-teal-400" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/intelligence"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-slate-800 bg-navy-900 px-3 py-2.5 text-sm text-slate-200"
            >
              <Radar className="h-4 w-4 text-teal-400" />
              Intelligence
            </Link>
            <Link
              href="/trusted-circle"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-slate-800 bg-navy-900 px-3 py-2.5 text-sm text-slate-200"
            >
              <Users className="h-4 w-4 text-teal-400" />
              Trusted Circle
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="primary" className="w-full" size="sm">Dashboard</Button>
                </Link>
                <Link href="/history" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="secondary" className="w-full" size="sm">History</Button>
                </Link>
                <Button variant="outline" size="sm" onClick={() => { logout(); setMobileOpen(false); }}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="outline" className="w-full" size="sm">Login</Button>
                </Link>
                <Link href="/signup" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="primary" className="w-full" size="sm">Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
