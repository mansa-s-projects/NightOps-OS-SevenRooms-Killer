import { requireUser } from "@/lib/auth/guards";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { BillingClient } from "@/components/billing/BillingClient";

export const dynamic = "force-dynamic";

async function getPayments() {
  try {
    const supabase = createServiceRoleClient();
    const { data } = await supabase
      .from("payments")
      .select("id, amount, currency, description, status, stripe_session_id, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    return (data || []) as Array<{
      id: string;
      amount: number;
      currency: string;
      description: string | null;
      status: string;
      stripe_session_id: string | null;
      created_at: string;
    }>;
  } catch {
    return [];
  }
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: { status?: string; session_id?: string };
}) {
  await requireUser();
  const payments = await getPayments();
  const status = searchParams?.status;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-[#d9ad61]">
          Billing &amp; Payments
        </h1>
        <p className="mt-2 text-sm text-[#9eb0b5]">
          Collect minimum spends and pre-payments via Stripe Checkout. Records are
          stored per organization and reconciled automatically on payment.
        </p>
      </header>

      {status === "success" && (
        <div className="mb-6 rounded-xl border border-green-800/50 bg-green-950/30 px-5 py-4 text-sm text-green-200">
          Payment succeeded — thank you. The record will update shortly once
          Stripe confirms the session.
        </div>
      )}
      {status === "cancelled" && (
        <div className="mb-6 rounded-xl border border-red-900/50 bg-red-950/30 px-5 py-4 text-sm text-red-200">
          Payment was cancelled. No charge was made.
        </div>
      )}

      <BillingClient />

      <section className="mt-12">
        <h2 className="mb-4 text-lg font-medium text-[#f2f2ed]">Recent payments</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-[#788080]">No payments recorded yet.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#202424]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0d0f0f] text-[#788080]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t border-[#202424]">
                    <td className="px-4 py-3 text-[#9eb0b5]">
                      {new Date(p.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[#f2f2ed]">
                      {p.description || "Venue service"}
                    </td>
                    <td className="px-4 py-3 text-[#f2f2ed]">
                      {(p.amount / 100).toLocaleString()} {p.currency.toUpperCase()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          p.status === "succeeded"
                            ? "text-green-400"
                            : p.status === "refunded"
                            ? "text-amber-400"
                            : p.status === "failed" || p.status === "cancelled"
                            ? "text-red-400"
                            : "text-[#9eb0b5]"
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
