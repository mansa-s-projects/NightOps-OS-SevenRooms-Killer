"use client";

import { useState, FormEvent } from "react";

export function WhatsAppNotify({ accent }: { accent: string }) {
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResult(null);
    if (!to || !message) {
      setResult({ ok: false, text: "Phone and message are required." });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/notify/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, message }),
      });
      const data = await res.json();
      if (res.status === 503) {
        setResult({ ok: false, text: "WhatsApp not configured yet (add WHATSAPP_* keys)." });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Send failed.");
      setResult({ ok: true, text: "Message queued via WhatsApp." });
      setMessage("");
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : "Send failed." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-[#0b0d0e] p-6">
      <h3 className="mb-1 text-sm font-semibold text-white">WhatsApp Notify</h3>
      <p className="mb-4 text-xs text-gray-500">
        Send a guest or VIP alert via the connected WhatsApp Business number.
      </p>
      <form onSubmit={handleSubmit} className="grid gap-3">
        <input
          type="tel"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder="Guest phone (e.g. 9715xxxxxxx)"
          className="h-10 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
        />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Message…"
          rows={3}
          className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-[#f7f0e5] outline-none focus:border-white/30"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-10 rounded-lg font-medium text-black transition disabled:opacity-50"
          style={{ background: accent }}
        >
          {loading ? "Sending…" : "Send WhatsApp"}
        </button>
        {result && (
          <p className={`text-xs ${result.ok ? "text-emerald-400" : "text-red-400"}`}>
            {result.text}
          </p>
        )}
      </form>
    </div>
  );
}
