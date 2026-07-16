"use client";

import { useState, FormEvent } from "react";

export function BillingClient() {
  const [amount, setAmount] = useState("500");
  const [currency, setCurrency] = useState("aed");
  const [description, setDescription] = useState("Table minimum spend");
  const [customerEmail, setCustomerEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Math.round(Number(amount) * 100), // convert to smallest unit
          currency,
          description,
          customerEmail: customerEmail || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        // 503 => Stripe secret key not set yet (expected until keys are added).
        if (res.status === 503) {
          setError(
            "Stripe is not configured yet. Add STRIPE_SECRET_KEY to .env.local to go live."
          );
          return;
        }
        throw new Error(data.error || "Checkout failed.");
      }
      // Redirect to the Stripe-hosted checkout page.
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-[#202424] bg-[#0d0f0f] p-6">
      <h2 className="mb-4 text-lg font-medium text-[#f2f2ed]">New payment</h2>
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs tracking-wide text-[#9eb0b5]">
            AMOUNT ({currency.toUpperCase()})
          </span>
          <input
            type="number"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#8ea5aa]/20 bg-black/25 px-3 text-[#f7f0e5] outline-none focus:border-[#d8ad60]/70"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs tracking-wide text-[#9eb0b5]">
            CURRENCY
          </span>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#8ea5aa]/20 bg-black/25 px-3 text-[#f7f0e5] outline-none focus:border-[#d8ad60]/70"
          >
            <option value="aed">AED</option>
            <option value="usd">USD</option>
            <option value="eur">EUR</option>
            <option value="gbp">GBP</option>
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs tracking-wide text-[#9eb0b5]">
            DESCRIPTION
          </span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-11 w-full rounded-lg border border-[#8ea5aa]/20 bg-black/25 px-3 text-[#f7f0e5] outline-none focus:border-[#d8ad60]/70"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-xs tracking-wide text-[#9eb0b5]">
            CUSTOMER EMAIL (optional)
          </span>
          <input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="guest@example.com"
            className="h-11 w-full rounded-lg border border-[#8ea5aa]/20 bg-black/25 px-3 text-[#f7f0e5] outline-none focus:border-[#d8ad60]/70"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="h-11 rounded-lg border border-[#f1d294]/35 bg-[linear-gradient(105deg,#9a6b27_0%,#e0b866_48%,#a8782f_100%)] px-6 font-medium tracking-wide text-[#06151a] transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Redirecting…" : "Pay with Stripe"}
          </button>
        </div>
      </form>
      {error && (
        <p className="mt-4 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      {info && (
        <p className="mt-4 rounded-lg border border-[#d8ad60]/30 bg-[#1a1408]/40 px-4 py-3 text-sm text-[#e4be7a]">
          {info}
        </p>
      )}
    </section>
  );
}
