import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { getProvider, SendResult } from "./provider";
import { renderTemplate } from "./template-engine";

// ============================================================
// Notification Queue Types
// ============================================================

export type NotificationChannel = "email" | "sms" | "whatsapp" | "internal";
export type NotificationMessageType =
  | "booking_request_received"
  | "reservation_confirmed"
  | "reservation_reminder"
  | "reservation_updated"
  | "reservation_rescheduled"
  | "reservation_cancelled"
  | "deposit_required"
  | "deposit_received"
  | "waitlist_confirmed"
  | "post_visit_followup";

export type QueueStatus =
  | "queued"
  | "processing"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "provider_unavailable"
  | "invalid_recipient"
  | "cancelled"
  | "retrying";

export interface QueueInput {
  organization_id: string;
  venue_id?: string;
  reservation_id?: string;
  booking_id?: string;
  guest_id?: string;
  message_type: string;
  channel: NotificationChannel;
  recipient: string;
  template_id?: string;
  rendered_subject?: string;
  rendered_body: string;
  scheduled_for?: string;
  max_retries?: number;
}

export interface QueueItem {
  id: string;
  organization_id: string;
  venue_id?: string;
  reservation_id?: string;
  booking_id?: string;
  guest_id?: string;
  message_type: string;
  channel: NotificationChannel;
  recipient: string;
  template_id?: string;
  rendered_subject?: string;
  rendered_body: string;
  idempotency_key: string;
  scheduled_for?: string;
  status: QueueStatus;
  retry_count: number;
  max_retries: number;
  next_retry_at?: string;
  provider?: string;
  provider_message_id?: string;
  error_code?: string;
  error_message?: string;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
  created_at?: string;
  updated_at?: string;
}

// ============================================================
// Idempotency Key Generation
// ============================================================

/**
 * Generates a deterministic idempotency key to prevent duplicate sends.
 * Uses SHA-256-like concatenation (not cryptographic, just a unique string).
 */
export function generateIdempotencyKey(
  reservationId: string | undefined,
  messageType: string,
  channel: string,
  recipient: string
): string {
  const parts = [reservationId ?? "none", messageType, channel, recipient, "v1"];
  return parts.join("::");
}

// ============================================================
// Queue Operations
// ============================================================

/**
 * Creates a notification_queue record.
 * Generates an idempotency key to prevent duplicate messages.
 */
export async function queueNotification(input: QueueInput): Promise<{
  ok: boolean;
  queueItem?: QueueItem;
  error?: string;
}> {
  const supabase = createServiceRoleClient();

  const idempotencyKey = generateIdempotencyKey(
    input.reservation_id,
    input.message_type,
    input.channel,
    input.recipient
  );

  // Check for existing queued notification with same idempotency key
  const { data: existing } = (await supabase
    .from("notification_queue")
    .select("id, status")
    .eq("idempotency_key", idempotencyKey)
    .in("status", ["queued", "processing", "sent", "delivered"])
    .maybeSingle()) as any;

  if (existing) {
    return {
      ok: true,
      queueItem: existing as QueueItem,
      error: "Duplicate notification prevented (already queued/processed)",
    };
  }

  const { data, error } = (await supabase
    .from("notification_queue")
    .insert({
      organization_id: input.organization_id,
      venue_id: input.venue_id ?? null,
      reservation_id: input.reservation_id ?? null,
      booking_id: input.booking_id ?? null,
      guest_id: input.guest_id ?? null,
      message_type: input.message_type,
      channel: input.channel,
      recipient: input.recipient,
      template_id: input.template_id ?? null,
      rendered_subject: input.rendered_subject ?? null,
      rendered_body: input.rendered_body,
      idempotency_key: idempotencyKey,
      scheduled_for: input.scheduled_for ?? null,
      status: "queued",
      retry_count: 0,
      max_retries: input.max_retries ?? 3,
    })
    .select("*")
    .single()) as any;

  if (error) {
    console.error("[NotificationQueue] Insert error:", error);
    return { ok: false, error: error.message ?? "Failed to queue notification" };
  }

  return { ok: true, queueItem: data as QueueItem };
}

/**
 * Sends a single notification via the correct provider.
 * Updates the queue record with the result.
 */
export async function sendNotification(queueItem: QueueItem): Promise<SendResult> {
  const supabase = createServiceRoleClient();
  const channel = queueItem.channel;

  // Skip internal channel — it's a log entry, not a real send
  if (channel === "internal") {
    await updateQueueStatus(queueItem.id, "sent", { provider: "internal" });
    return { ok: true, providerMessageId: "internal" };
  }

  const provider = getProvider(channel);
  if (!provider) {
    await updateQueueStatus(queueItem.id, "provider_unavailable", {
      errorCode: "no_provider",
      errorMessage: `No provider registered for channel: ${channel}`,
    });
    return { ok: false, errorCode: "no_provider", errorMessage: `No provider for ${channel}` };
  }

  const providerStatus = provider.status();
  if (providerStatus === "provider_unavailable") {
    await updateQueueStatus(queueItem.id, "provider_unavailable", {
      errorCode: "provider_unavailable",
      errorMessage: `${provider.name} is not configured for ${channel}`,
    });
    return { ok: false, errorCode: "provider_unavailable", errorMessage: `${provider.name} unavailable` };
  }

  // Mark as processing
  await updateQueueStatus(queueItem.id, "processing");

  const result = await provider.send(
    queueItem.recipient,
    queueItem.rendered_subject ?? null,
    queueItem.rendered_body
  );

  if (result.ok) {
    await updateQueueStatus(queueItem.id, "sent", {
      provider: provider.name,
      providerMessageId: result.providerMessageId,
      sentAt: new Date().toISOString(),
    });
  } else {
    const newStatus: QueueStatus =
      result.errorCode === "provider_unavailable" ? "provider_unavailable" : "failed";
    await updateQueueStatus(queueItem.id, newStatus, {
      provider: provider.name,
      errorCode: result.errorCode,
      errorMessage: result.errorMessage,
    });
  }

  return result;
}

/**
 * Processes all pending notifications (queued or retrying).
 * Called by cron or API endpoint.
 */
export async function processQueue(): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
}> {
  const supabase = createServiceRoleClient();

  // Fetch next batch of pending notifications
  const now = new Date().toISOString();
  const { data: pending } = (await supabase
    .from("notification_queue")
    .select("*")
    .in("status", ["queued", "retrying"])
    .or(`scheduled_for.is.null,scheduled_for.lte.${now}`)
    .order("created_at", { ascending: true })
    .limit(50)) as any;

  if (!pending || pending.length === 0) {
    return { processed: 0, succeeded: 0, failed: 0 };
  }

  let succeeded = 0;
  let failed = 0;

  for (const item of pending as QueueItem[]) {
    const result = await sendNotification(item);
    if (result.ok) {
      succeeded++;
    } else {
      failed++;
    }
  }

  return { processed: pending.length, succeeded, failed };
}

/**
 * Checks guest communication preferences before sending.
 */
export async function canSendToGuest(
  guestId: string,
  channel: NotificationChannel
): Promise<boolean> {
  const supabase = createServiceRoleClient();

  const { data: prefs } = (await supabase
    .from("guest_communication_preferences")
    .select("*")
    .eq("guest_id", guestId)
    .maybeSingle()) as any;

  if (!prefs) return true; // Default: allow if no preferences set

  if (channel === "email") return prefs.transactional_email_enabled !== false;
  if (channel === "sms") return prefs.transactional_sms_enabled !== false;
  if (channel === "whatsapp") return prefs.transactional_whatsapp_enabled !== false;

  return true;
}

/**
 * Retries failed notifications up to maxRetries.
 */
export async function retryFailed(maxRetries = 3): Promise<{
  retried: number;
  errors: string[];
}> {
  const supabase = createServiceRoleClient();

  const { data: failed } = (await supabase
    .from("notification_queue")
    .select("*")
    .eq("status", "failed")
    .lt("retry_count", maxRetries)
    .order("next_retry_at", { ascending: true, nullsFirst: true })
    .limit(25)) as any;

  if (!failed || failed.length === 0) {
    return { retried: 0, errors: [] };
  }

  const errors: string[] = [];
  let retried = 0;

  for (const item of failed as QueueItem[]) {
    const newRetryCount = (item.retry_count ?? 0) + 1;

    if (newRetryCount > maxRetries) {
      // Mark as permanently failed
      await updateQueueStatus(item.id, "failed", {
        errorMessage: `Exceeded max retries (${maxRetries})`,
      });
      continue;
    }

    // Calculate exponential backoff: 5min, 15min, 1hr
    const backoffMinutes = [5, 15, 60][newRetryCount - 1] ?? 120;
    const nextRetryAt = new Date(Date.now() + backoffMinutes * 60 * 1000).toISOString();

    const { error: updateErr } = (await supabase
      .from("notification_queue")
      .update({
        status: "retrying",
        retry_count: newRetryCount,
        next_retry_at: nextRetryAt,
        updated_at: new Date().toISOString(),
      } as any)
      .eq("id", item.id)) as any;

    if (updateErr) {
      errors.push(`Failed to update ${item.id}: ${updateErr.message}`);
    } else {
      retried++;
    }
  }

  return { retried, errors };
}

// ============================================================
// Helpers
// ============================================================

async function updateQueueStatus(
  id: string,
  status: QueueStatus,
  extra?: {
    provider?: string;
    providerMessageId?: string;
    errorCode?: string;
    errorMessage?: string;
    sentAt?: string;
  }
): Promise<void> {
  const supabase = createServiceRoleClient();

  const update: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };

  if (extra?.provider) update.provider = extra.provider;
  if (extra?.providerMessageId) update.provider_message_id = extra.providerMessageId;
  if (extra?.errorCode) update.error_code = extra.errorCode;
  if (extra?.errorMessage) update.error_message = extra.errorMessage;
  if (extra?.sentAt) update.sent_at = extra.sentAt;
  if (status === "processing") update.sent_at = null; // clear on retry

  (await supabase.from("notification_queue").update(update as any).eq("id", id)) as any;
}

/**
 * Get notification queue items for a specific reservation.
 */
export async function getNotificationsForReservation(
  reservationId: string
): Promise<QueueItem[]> {
  const supabase = createServiceRoleClient();

  const { data } = (await supabase
    .from("notification_queue")
    .select("*")
    .eq("reservation_id", reservationId)
    .order("created_at", { ascending: false })
    .limit(50)) as any;

  return (data ?? []) as QueueItem[];
}

/**
 * Get notification queue items for a specific booking.
 */
export async function getNotificationsForBooking(bookingId: string): Promise<QueueItem[]> {
  const supabase = createServiceRoleClient();

  const { data } = (await supabase
    .from("notification_queue")
    .select("*")
    .eq("booking_id", bookingId)
    .order("created_at", { ascending: false })
    .limit(50)) as any;

  return (data ?? []) as QueueItem[];
}

/**
 * Convenience: queue a template-based notification by looking up
 * the template, rendering it, and queuing the result.
 */
export async function queueTemplateNotification(input: {
  organization_id: string;
  venue_id?: string;
  reservation_id?: string;
  booking_id?: string;
  guest_id?: string;
  message_type: string;
  channel: NotificationChannel;
  recipient: string;
  language?: string;
  variables: Record<string, string>;
  scheduled_for?: string;
}): Promise<{
  ok: boolean;
  queueItem?: QueueItem;
  error?: string;
}> {
  const supabase = createServiceRoleClient();

  // Find the matching template
  const { data: template } = (await supabase
    .from("notification_templates")
    .select("*")
    .eq("organization_id", input.organization_id)
    .eq("venue_id", input.venue_id ?? input.venue_id)
    .eq("message_type", input.message_type)
    .eq("channel", input.channel)
    .eq("language", input.language ?? "en")
    .eq("active", true)
    .maybeSingle()) as any;

  if (!template) {
    return {
      ok: false,
      error: `No active template found for ${input.message_type}/${input.channel}/${input.language ?? "en"}`,
    };
  }

  const renderedSubject = template.subject_template
    ? renderTemplate(template.subject_template, input.variables)
    : undefined;
  const renderedBody = renderTemplate(template.body_template, input.variables);

  return queueNotification({
    organization_id: input.organization_id,
    venue_id: input.venue_id,
    reservation_id: input.reservation_id,
    booking_id: input.booking_id,
    guest_id: input.guest_id,
    message_type: input.message_type,
    channel: input.channel,
    recipient: input.recipient,
    template_id: template.id,
    rendered_subject: renderedSubject,
    rendered_body: renderedBody,
    scheduled_for: input.scheduled_for,
  });
}