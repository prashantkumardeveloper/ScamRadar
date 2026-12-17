"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, Mail, Phone, Plus, Trash2, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { formatDateTime, formatScoreBadge } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader } from "@/components/ui/primitives";

interface Contact {
  id: string;
  name: string;
  relationship_label: string;
  email: string;
  phone: string | null;
  created_at: string;
}

interface AlertLog {
  id: string;
  contact_id: string;
  scan_type: string;
  verdict: string;
  risk_score: number;
  summary: string;
  delivery_status: string;
  created_at: string;
}

export default function TrustedCirclePage() {
  const { user, loading: authLoading } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("Family Member");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [c, a] = await Promise.all([
        apiRequest<Contact[]>("/api/v1/trusted-circle/contacts"),
        apiRequest<AlertLog[]>("/api/v1/trusted-circle/alerts"),
      ]);
      setContacts(c);
      setAlerts(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Trusted Circle.");
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest<Contact>("/api/v1/trusted-circle/contacts", {
        method: "POST",
        body: JSON.stringify({
          name,
          relationship_label: relationship,
          email,
          phone: phone.trim() || null,
        }),
      });
      setName("");
      setEmail("");
      setPhone("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add contact.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/v1/trusted-circle/contacts/${id}`, { method: "DELETE" });
    await loadData();
  };

  if (authLoading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-slate-400">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <Users className="mx-auto h-10 w-10 text-teal-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">Trusted Circle</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to add family members or trusted advisors who can give you a second opinion on suspicious messages.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login"><Button variant="primary">Sign In</Button></Link>
            <Link href="/signup"><Button variant="outline">Create Account</Button></Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-teal-400">
          <Users className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">Trusted Circle</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
          Family &amp; Second-Opinion Contacts
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          ScamRadar never notifies contacts automatically. Alerts are sent only after your explicit confirmation on a scan result.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="text-base font-semibold text-white">Add Trusted Contact</h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddContact} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Contact Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Relationship</label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                >
                  <option value="Family Member">Family Member</option>
                  <option value="Son / Daughter">Son / Daughter</option>
                  <option value="Parent">Parent</option>
                  <option value="Friend / Advisor">Friend / Advisor</option>
                  <option value="Business Partner">Business Partner</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Email (for alerts)</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Phone (optional)</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white"
                />
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                <Plus className="h-4 w-4" />
                {submitting ? "Adding..." : "Add Trusted Contact"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <h2 className="text-base font-semibold text-white">Your Contacts ({contacts.length})</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {contacts.length === 0 ? (
                <p className="text-sm text-slate-400">No trusted contacts added yet.</p>
              ) : (
                contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-navy-950 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {c.name}{" "}
                        <span className="text-xs font-normal text-teal-400">({c.relationship_label})</span>
                      </p>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{c.email}</span>
                        {c.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{c.phone}</span>}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(c.id)} title="Remove contact">
                      <Trash2 className="h-4 w-4 text-rose-400" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Confirmed Alert History ({alerts.length})</h2>
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Lock className="h-3.5 w-3.5 text-teal-400" /> Explicit consent only
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No alerts sent yet. After running any scan, click &ldquo;Ask Trusted Circle&rdquo;.
                </p>
              ) : (
                alerts.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-800 bg-navy-950 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge className={formatScoreBadge(a.verdict)}>
                        {a.verdict} ({a.risk_score}/100)
                      </Badge>
                      <span className="text-slate-400">{formatDateTime(a.created_at)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-slate-300">{a.summary}</p>
                    <p className="mt-1.5 text-[11px] text-sky-400">Status: {a.delivery_status}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
