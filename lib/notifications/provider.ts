import "server-only";

// ============================================================
// Provider Abstraction for Notification Channels
// ============================================================

export interface SendResult {
  ok: boolean;
  providerMessageId?: string;
  errorCode?: string;
  errorMessage?: string;
}

export type ProviderStatus = "available" | "provider_unavailable";

export interface NotificationProvider {
  readonly channel: "email" | "sms" | "whatsapp";
  readonly name: string;
  status(): ProviderStatus;
  send(to: string, subject: string | null, body: string): Promise<SendResult>;
}

// ============================================================
// Email Provider (Resend API or fallback console log)
// ============================================================

const RESEND_API_KEY = (process.env.RESEND_API_KEY || "").trim();
const RESEND_FROM = (process.env.RESEND_FROM_EMAIL || "noreply@nightops.app").trim();
const RESEND_API_URL = "https://api.resend.com/emails";

const PLACEHOLDER_VALUES = new Set(["", "re_...", "your-resend-api-key"]);

export class EmailProvider implements NotificationProvider {
  readonly channel = "email" as const;
  readonly name = "Resend";

  status(): ProviderStatus {
    if (RESEND_API_KEY && !PLACEHOLDER_VALUES.has(RESEND_API_KEY)) {
      return "available";
    }
    return "provider_unavailable";
  }

  async send(to: string, subject: string | null, body: string): Promise<SendResult> {
    const s = this.status();
    if (s === "provider_unavailable") {
      console.log(`[EmailProvider] Resend not configured — would send email to ${to}:`, {
        subject,
        body: body.substring(0, 200),
      });
      return { ok: false, errorCode: "provider_unavailable", errorMessage: "Resend API key not configured" };
    }

    try {
      const res = await fetch(RESEND_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: RESEND_FROM,
          to: [to],
          subject: subject ?? "",
          html: body.replace(/\n/g, "<br/>"),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        statusCode?: number;
        message?: string;
        name?: string;
      };

      if (!res.ok) {
        return {
          ok: false,
          errorCode: `resend_${res.status}`,
          errorMessage: data.message ?? data.name ?? `HTTP ${res.status}`,
        };
      }

      return { ok: true, providerMessageId: data.id };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown Resend error";
      return { ok: false, errorCode: "resend_exception", errorMessage: msg };
    }
  }
}

// ============================================================
// SMS Provider (Twilio API or fallback console log)
// ============================================================

const TWILIO_ACCOUNT_SID = (process.env.TWILIO_ACCOUNT_SID || "").trim();
const TWILIO_AUTH_TOKEN = (process.env.TWILIO_AUTH_TOKEN || "").trim();
const TWILIO_FROM = (process.env.TWILIO_FROM_NUMBER || "").trim();

export class SmsProvider implements NotificationProvider {
  readonly channel = "sms" as const;
  readonly name = "Twilio";

  status(): ProviderStatus {
    if (
      TWILIO_ACCOUNT_SID &&
      TWILIO_AUTH_TOKEN &&
      TWILIO_FROM &&
      !PLACEHOLDER_VALUES.has(TWILIO_ACCOUNT_SID) &&
      !PLACEHOLDER_VALUES.has(TWILIO_AUTH_TOKEN) &&
      !PLACEHOLDER_VALUES.has(TWILIO_FROM)
    ) {
      return "available";
    }
    return "provider_unavailable";
  }

  async send(to: string, _subject: string | null, body: string): Promise<SendResult> {
    const s = this.status();
    if (s === "provider_unavailable") {
      console.log(`[SmsProvider] Twilio not configured — would send SMS to ${to}:`, {
        body: body.substring(0, 200),
      });
      return { ok: false, errorCode: "provider_unavailable", errorMessage: "Twilio not configured" };
    }

    try {
      const auth = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            To: to,
            From: TWILIO_FROM,
            Body: body,
          }).toString(),
        }
      );

      const data = (await res.json().catch(() => ({}))) as {
        sid?: string;
        status?: string;
        code?: number;
        message?: string;
      };

      if (!res.ok) {
        return {
          ok: false,
          errorCode: `twilio_${data.code ?? res.status}`,
          errorMessage: data.message ?? `HTTP ${res.status}`,
        };
      }

      return { ok: true, providerMessageId: data.sid };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown Twilio error";
      return { ok: false, errorCode: "twilio_exception", errorMessage: msg };
    }
  }
}

// ============================================================
// WhatsApp Provider (Meta Cloud API)
// ============================================================

const WHATSAPP_API_URL = (process.env.WHATSAPP_API_URL || "https://graph.facebook.com/v18.0").trim();
const WHATSAPP_PHONE_NUMBER_ID = (process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || "").trim();
const WHATSAPP_ACCESS_TOKEN = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();

export class WhatsAppProvider implements NotificationProvider {
  readonly channel = "whatsapp" as const;
  readonly name = "Meta WhatsApp";

  status(): ProviderStatus {
    if (
      WHATSAPP_PHONE_NUMBER_ID &&
      WHATSAPP_ACCESS_TOKEN &&
      !PLACEHOLDER_VALUES.has(WHATSAPP_PHONE_NUMBER_ID) &&
      !PLACEHOLDER_VALUES.has(WHATSAPP_ACCESS_TOKEN)
    ) {
      return "available";
    }
    return "provider_unavailable";
  }

  async send(to: string, _subject: string | null, body: string): Promise<SendResult> {
    const s = this.status();
    if (s === "provider_unavailable") {
      console.log(`[WhatsAppProvider] Meta not configured — would send WhatsApp to ${to}:`, {
        body: body.substring(0, 200),
      });
      return { ok: false, errorCode: "provider_unavailable", errorMessage: "WhatsApp not configured" };
    }

    try {
      const res = await fetch(
        `${WHATSAPP_API_URL}/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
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
        return {
          ok: false,
          errorCode: `whatsapp_${res.status}`,
          errorMessage: data.error?.message ?? `HTTP ${res.status}`,
        };
      }

      return { ok: true, providerMessageId: data.messages[0].id };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown WhatsApp error";
      return { ok: false, errorCode: "whatsapp_exception", errorMessage: msg };
    }
  }
}

// ============================================================
// Provider Registry
// ============================================================

const providers = new Map<string, NotificationProvider>([
  ["email", new EmailProvider()],
  ["sms", new SmsProvider()],
  ["whatsapp", new WhatsAppProvider()],
]);

export function getProvider(channel: string): NotificationProvider | undefined {
  return providers.get(channel);
}

export function getAvailableProviders(): NotificationProvider[] {
  return Array.from(providers.values()).filter((p) => p.status() === "available");
}

export function getAllProviders(): NotificationProvider[] {
  return Array.from(providers.values());
}