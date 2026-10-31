import "server-only";

/**
 * NightOps AI Concierge — server-side OpenRouter integration.
 *
 * Uses 100% FREE models from OpenRouter — no credits needed.
 * Models are tried in priority order; if one fails (429/503/overloaded)
 * the next is automatically attempted.
 *
 * Required env:
 *   - OPENROUTER_API_KEY  (your OpenRouter key — free tier is fine)
 *
 * Optional env:
 *   - OPENROUTER_MODEL    (force a specific model, overrides free list)
 *   - NEXT_PUBLIC_APP_URL (used as HTTP-Referer header)
 */

const BASE_URL = "https://openrouter.ai/api/v1";

const API_KEY = (process.env.OPENROUTER_API_KEY || "").trim();

/**
 * Priority-ordered list of FREE OpenRouter models (all have `:free` suffix).
 * These are free with any OpenRouter account — no credits required.
 * We try them in order and fall back if one is rate-limited or overloaded.
 *
 * @see https://openrouter.ai/models?q=:free
 */
export const FREE_MODELS = [
  // Google Gemini family (fastest, most available)
  "google/gemini-2.0-flash-exp:free",         // Gemini 2.0 Flash Exp — state-of-the-art free
  "google/gemini-flash-1.5-8b:free",          // Gemini Flash 1.5 8B — extremely fast
  "google/gemini-1.5-flash:free",             // Gemini 1.5 Flash — consistent performer

  // Meta Llama family (strong open-source models)
  "meta-llama/llama-3.3-70b-instruct:free",   // Llama 3.3 70B — strongest open-source
  "meta-llama/llama-3.1-70b-instruct:free",   // Llama 3.1 70B — reliable high-performance
  "meta-llama/llama-3.2-11b-vision-instruct:free", // Llama 3.2 11B — vision-capable
  "meta-llama/llama-3.1-8b-instruct:free",    // Llama 3.1 8B — lightweight & efficient

  // Qwen family (Chinese LLMs, very capable)
  "qwen/qwen3-8b:free",                       // Qwen 3 8B — multilingual
  "qwen/qwen-2.5-7b-instruct:free",           // Qwen 2.5 7B — instruction-tuned

  // DeepSeek family (reasoning & chat)
  "deepseek/deepseek-r1:free",                // DeepSeek R1 — reasoning model
  "deepseek/deepseek-chat:free",              // DeepSeek Chat v3 — general purpose

  // Mistral family (European open-source)
  "mistralai/mistral-7b-instruct:free",       // Mistral 7B — reliable fallback
  "mistralai/mistral-nemo:free",              // Mistral Nemo — newer variant

  // Additional fallbacks
  "nousresearch/hermes-3-sonnet:free",        // Hermes 3 Sonnet — creative & conversational
  "openchat/openchat-8b:free",                // OpenChat 8B — efficient alternative
] as const;

export type FreeModel = (typeof FREE_MODELS)[number];

// Allow env override, otherwise use first free model as default
export const CONCIERGE_MODEL: string =
  process.env.OPENROUTER_MODEL || FREE_MODELS[0];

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
  const hasSystem = history.some((m) => m.role === "system");
  const base: ConciergeMessage[] = hasSystem
    ? history
    : [{ role: "system", content: CONCIERGE_SYSTEM_PROMPT }, ...history];
  // Clamp to last 20 messages to stay within free-tier context limits
  return base.slice(-20);
}

function makeHeaders() {
  return {
    Authorization: `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://nightops.os",
    "X-Title": "NightOps OS Concierge",
  };
}

/** Models to try when the primary fails (429, 503, overloaded) */
const RETRYABLE_STATUSES = new Set([429, 503, 502, 529]);

/**
 * Stream a concierge reply using free models with automatic fallback.
 * Returns the raw OpenRouter SSE stream body for forwarding to the client.
 */
export async function streamConciergeReply(
  history: ConciergeMessage[],
  modelOverride?: string
): Promise<{ stream: ReadableStream<Uint8Array>; model: string }> {
  if (!API_KEY) {
    throw new Error("Concierge is not configured (missing OPENROUTER_API_KEY).");
  }

  const modelsToTry = modelOverride
    ? [modelOverride, ...FREE_MODELS]
    : [CONCIERGE_MODEL, ...FREE_MODELS.filter((m) => m !== CONCIERGE_MODEL)];

  let lastError = "";

  for (const model of modelsToTry) {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: makeHeaders(),
      body: JSON.stringify({
        model,
        messages: buildMessages(history),
        stream: true,
        temperature: 0.4,
        max_tokens: 1024,
      }),
    });

    if (res.ok && res.body) {
      return { stream: res.body, model };
    }

    const text = await res.text().catch(() => "");
    lastError = `${model} → ${res.status}: ${text.slice(0, 200)}`;

    if (!RETRYABLE_STATUSES.has(res.status)) {
      // Non-retryable error (e.g. 401 bad key, 400 bad request) — stop immediately
      throw new Error(`OpenRouter error: ${lastError}`);
    }

    // 429/503 — model is overloaded, try next
    console.warn(`[concierge] ${model} unavailable, trying next free model…`);
  }

  throw new Error(`All free models failed. Last error: ${lastError}`);
}

/**
 * One-shot (non-streaming) reply with free-model fallback.
 */
export async function conciergeReply(
  history: ConciergeMessage[],
  modelOverride?: string
): Promise<{ text: string; model: string }> {
  if (!API_KEY) {
    throw new Error("Concierge is not configured (missing OPENROUTER_API_KEY).");
  }

  const modelsToTry = modelOverride
    ? [modelOverride, ...FREE_MODELS]
    : [CONCIERGE_MODEL, ...FREE_MODELS.filter((m) => m !== CONCIERGE_MODEL)];

  let lastError = "";

  for (const model of modelsToTry) {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: makeHeaders(),
      body: JSON.stringify({
        model,
        messages: buildMessages(history),
        stream: false,
        temperature: 0.4,
        max_tokens: 1024,
      }),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      return {
        text: json.choices?.[0]?.message?.content?.trim() || "",
        model,
      };
    }

    const text = await res.text().catch(() => "");
    lastError = `${model} → ${res.status}: ${text.slice(0, 200)}`;

    if (!RETRYABLE_STATUSES.has(res.status)) {
      throw new Error(`OpenRouter error: ${lastError}`);
    }

    console.warn(`[concierge] ${model} unavailable, trying next free model…`);
  }

  throw new Error(`All free models failed. Last error: ${lastError}`);
}
