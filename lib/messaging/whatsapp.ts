import "server-only";

/**
 * WhatsApp Business messaging via the Meta Graph API (Cloud API).
 * No SDK required — pure REST. Used for guest/VIP alerts and operational comms.
 *
 * Required env:
 *   - WHATSAPP_API_URL           (e.g. https://graph.facebook.com/v18.0)
 *   - WHATSAPP_BUSINESS_ACCOUNT_ID (the Phone Number ID to send from)
 *   - WHATSAPP_ACCESS_TOKEN
 */

const API_URL = (process.env.WHATSAPP_API_URL || "https://graph.facebook.com/v18.0").trim();
const PHONE_NUMBER_ID = (process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || "").trim();
const ACCESS_TOKEN = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();

// Values that are clearly placeholders rather than real credentials.
const PLACEHOLDER = new Set([
  "your-phone-number-id",
  "your-account-id",
  "your-access-token",
  "",
]);

export function isWhatsAppConfigured(): boolean {
  return Boolean(PHONE_NUMBER_ID) && Boolean(ACCESS_TOKEN) && !PLACEHOLDER.has(PHONE_NUMBER_ID) && !PLACEHOLDER.has(ACCESS_TOKEN);
}

export interface WhatsAppResult {
  ok: boolean;
  id?: string;
  error?: string;
}

/**
 * Send a free-form text message. For production template-gated sends (pre-opt-in),
 * use sendTemplate instead.
 */
export async function sendWhatsAppText(to: string, body: string): Promise<WhatsAppResult> {
  if (!isWhatsAppConfigured()) {
    return { ok: false, error: "WhatsApp is not configured" };
  }
  const res = await fetch(
    `${API_URL}/${PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { preview_url: false, body },
      }),
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    messages?: { id: string }[];
    error?: { message?: string };
  };

  if (!res.ok || !data.messages?.[0]?.id) {
    return { ok: false, error: data.error?.message || `HTTP ${res.status}` };
  }
  return { ok: true, id: data.messages[0].id };
}

/**
 * Send a pre-approved template message (required for first-touch / pre-opt-in).
 */
export async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  languageCode = "en",
  components: unknown[] = []
): Promise<WhatsAppResult> {
  if (!isWhatsAppConfigured()) {
    return { ok: false, error: "WhatsApp is not configured" };
  }
  const res = await fetch(`${API_URL}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: { name: templateName, language: { code: languageCode }, components },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    messages?: { id: string }[];
    error?: { message?: string };
  };

  if (!res.ok || !data.messages?.[0]?.id) {
    return { ok: false, error: data.error?.message || `HTTP ${res.status}` };
  }
  return { ok: true, id: data.messages[0].id };
}
