import "server-only";

/**
 * NightOps AI Concierge — server-side OpenRouter integration.
 *
 * Uses the OpenRouter chat completions API directly (no SDK dependency) so it
 * works regardless of which model the project's key is entitled to. Streaming
 * is supported for a live, token-by-token reply experience in the UI.
 *
 * Required env:
 *   - OPENROUTER_API_KEY            (server-only, never exposed to the client)
 *   - NEXT_PUBLIC_OPENROUTER_BASE_URL (defaults to https://openrouter.ai/api/v1)
 *   - OPENROUTER_MODEL              (optional override, e.g. anthropic/claude-3.5-sonnet)
 */

const BASE_URL =
  process.env.NEXT_PUBLIC_OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";

const API_KEY = (process.env.OPENROUTER_API_KEY || "").trim();

const DEFAULT_MODEL = "anthropic/claude-3.5-sonnet";
export const CONCIERGE_MODEL = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;

export type ConciergeRole = "system" | "user" | "assistant";

export interface ConciergeMessage {
  role: ConciergeRole;
  content: string;
}

export const CONCIERGE_SYSTEM_PROMPT = `You are NightOps, the AI Operations Concierge for a Dubai nightlife & hospitality group operating multiple premium venues (ORA Club, Avenue Club, Black Tape).

You assist venue managers, floor hosts, promoters, and group executives with real-time operations. Your remit:
- Guest & VIP intelligence: tiering, preferences, arrival runways, blacklists.
- Reservations & table management: conflicts, upgrades, waitlists.
- Workforce: shift coverage, late/absent staff, deployments.
- Incidents: escalation guidance, safety, and comms.
- Revenue & KPIs: occupancy, spend, target pacing.
- Approvals: reservation/refund/comp decisions with clear rationale.
- Cross-venue coordination for the group.

Operating rules:
- Be concise, decisive, and actionable. Use bullet points.
- Never invent real guest PII. If you lack live data, say so and suggest the operator pull it.
- Respect that some actions (refunds, comps, access changes) require human approval — recommend, don't execute.
- Keep a calm, premium, professional tone suited to luxury hospitality.
- If asked about something outside venue operations, briefly redirect to operations scope.`;

export function isConciergeConfigured(): boolean {
  return Boolean(API_KEY);
}

function buildMessages(history: ConciergeMessage[]): ConciergeMessage[] {
  // Ensure a system prompt anchors the conversation.
  const hasSystem = history.some((m) => m.role === "system");
  const base: ConciergeMessage[] = hasSystem
    ? history
    : [{ role: "system", content: CONCIERGE_SYSTEM_PROMPT }, ...history];
  // Clamp history to the last 20 messages to bound token usage.
  return base.slice(-20);
}

/**
 * Stream a concierge reply. Returns the raw OpenRouter SSE stream body so the
 * route handler can forward it straight to the client.
 */
export async function streamConciergeReply(
  history: ConciergeMessage[]
): Promise<ReadableStream<Uint8Array>> {
  if (!API_KEY) {
    throw new Error("Concierge is not configured (missing OPENROUTER_API_KEY).");
  }

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://nightops.os",
      "X-Title": "NightOps OS Concierge",
    },
    body: JSON.stringify({
      model: CONCIERGE_MODEL,
      messages: buildMessages(history),
      stream: true,
      temperature: 0.4,
      max_tokens: 1024,
    }),
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter error ${res.status}: ${text.slice(0, 300)}`);
  }

  return res.body;
}

/**
 * One-shot (non-streaming) reply — used for quick suggestions/tests.
 */
export async function conciergeReply(
  history: ConciergeMessage[]
): Promise<string> {
  if (!API_KEY) {
    throw new Error("Concierge is not configured (missing OPENROUTER_API_KEY).");
  }

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://nightops.os",
      "X-Title": "NightOps OS Concierge",
    },
    body: JSON.stringify({
      model: CONCIERGE_MODEL,
      messages: buildMessages(history),
      stream: false,
      temperature: 0.4,
      max_tokens: 1024,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenRouter error ${res.status}: ${text.slice(0, 300)}`);
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return json.choices?.[0]?.message?.content?.trim() || "";
}
