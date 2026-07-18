"use client";

import { useState, useEffect, useCallback } from "react";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import {
  CheckCircle,
  XCircle,
  Clock,
  Send,
  Eye,
  RefreshCw,
  AlertTriangle,
  Loader2,
} from "lucide-react";

// ============================================================
// Types
// ============================================================

interface QueueItem {
  id: string;
  channel: string;
  message_type: string;
  recipient: string;
  rendered_subject?: string;
  rendered_body: string;
  status: string;
  retry_count: number;
  max_retries: number;
  error_code?: string;
  error_message?: string;
  provider?: string;
  provider_message_id?: string;
  sent_at?: string;
  delivered_at?: string;
  created_at?: string;
}

interface NotificationPanelProps {
  reservationId?: string;
  bookingId?: string;
  guestId?: string;
  venueSlug: string;
  organizationId: string;
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  accentColor?: string;
}

// ============================================================
// Status Badge Component
// ============================================================

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    queued: {
      bg: "bg-blue-500/10 border-blue-500/30",
      text: "text-blue-400",
      icon: <Clock className="w-3 h-3" />,
    },
    processing: {
      bg: "bg-yellow-500/10 border-yellow-500/30",
      text: "text-yellow-400",
      icon: <Loader2 className="w-3 h-3 animate-spin" />,
    },
    sent: {
      bg: "bg-emerald-500/10 border-emerald-500/30",
      text: "text-emerald-400",
      icon: <Send className="w-3 h-3" />,
    },
    delivered: {
      bg: "bg-emerald-500/10 border-emerald-500/30",
      text: "text-emerald-400",
      icon: <CheckCircle className="w-3 h-3" />,
    },
    read: {
      bg: "bg-emerald-500/10 border-emerald-500/30",
      text: "text-emerald-400",
      icon: <Eye className="w-3 h-3" />,
    },
    failed: {
      bg: "bg-red-500/10 border-red-500/30",
      text: "text-red-400",
      icon: <XCircle className="w-3 h-3" />,
    },
    provider_unavailable: {
      bg: "bg-orange-500/10 border-orange-500/30",
      text: "text-orange-400",
      icon: <AlertTriangle className="w-3 h-3" />,
    },
    retrying: {
      bg: "bg-purple-500/10 border-purple-500/30",
      text: "text-purple-400",
      icon: <RefreshCw className="w-3 h-3" />,
    },
    cancelled: {
      bg: "bg-gray-500/10 border-gray-500/30",
      text: "text-gray-400",
      icon: <XCircle className="w-3 h-3" />,
    },
  };

  const style = styles[status] ?? {
    bg: "bg-gray-500/10 border-gray-500/30",
    text: "text-gray-400",
    icon: <Clock className="w-3 h-3" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium ${style.bg} ${style.text}`}
    >
      {style.icon}
      {status}
    </span>
  );
}

// ============================================================
// Channel Badge
// ============================================================

function ChannelBadge({ channel }: { channel: string }) {
  const colors: Record<string, string> = {
    email: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    sms: "bg-green-500/20 text-green-300 border-green-500/30",
    whatsapp: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    internal: "bg-gray-500/20 text-gray-300 border-gray-500/30",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium uppercase ${
        colors[channel] ?? "bg-gray-500/20 text-gray-300"
      }`}
    >
      {channel}
    </span>
  );
}

// ============================================================
// Main Notification Panel Component
// ============================================================

export function NotificationPanel({
  reservationId,
  bookingId,
  guestId,
  venueSlug,
  organizationId,
  guestName,
  guestPhone,
  guestEmail,
  accentColor = "#d8aa55",
}: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<QueueItem | null>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!reservationId && !bookingId) return;

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (reservationId) params.set("reservation_id", reservationId);
      if (bookingId) params.set("booking_id", bookingId);

      const res = await fetch(`/api/notifications/send?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to load notifications");
      } else {
        setNotifications(data.notifications ?? []);
      }
    } catch (err) {
      setError("Failed to load notifications");
      console.error("NotificationPanel fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [reservationId, bookingId]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleResend = async (item: QueueItem) => {
    if (!item.recipient || !item.rendered_body) return;

    setSending(true);
    setSendResult(null);

    try {
      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          reservation_id: reservationId,
          booking_id: bookingId,
          guest_id: guestId,
          message_type: item.message_type,
          channel: item.channel,
          recipient: item.recipient,
          body: item.rendered_body,
          subject: item.rendered_subject,
          send_now: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSendResult(`Failed: ${data.error || "Unknown error"}`);
      } else {
        setSendResult("Message sent successfully!");
        fetchNotifications();
      }
    } catch (err) {
      setSendResult("Network error while sending");
    } finally {
      setSending(false);
    }
  };

  const handleSendConfirmation = async (channel: string) => {
    if (!organizationId) return;

    setSending(true);
    setSendResult(null);

    const recipient =
      channel === "email" ? guestEmail : guestPhone;

    if (!recipient) {
      setSendResult(`No ${channel} contact available for this guest`);
      setSending(false);
      return;
    }

    try {
      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          reservation_id: reservationId,
          booking_id: bookingId,
          guest_id: guestId,
          message_type: "reservation_confirmed",
          channel,
          recipient,
          use_template: true,
          variables: {
            venue_name: venueSlug,
            guest_first_name: guestName || "Guest",
            booking_reference: reservationId?.substring(0, 8) || "",
            reservation_date: new Date().toLocaleDateString(),
            reservation_time: "—",
            guest_count: "—",
            arrival_instructions: "Please arrive 15 minutes before your reservation.",
            management_url: `${window.location.origin}/v/${venueSlug}/reservations`,
            calendar_url: "",
            venue_phone: "",
          },
          send_now: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSendResult(`Failed: ${data.error || "Unknown error"}`);
      } else {
        setSendResult("Confirmation queued and sending!");
        fetchNotifications();
      }
    } catch (err) {
      setSendResult("Network error");
    } finally {
      setSending(false);
    }
  };

  // Empty state
  if (!loading && notifications.length === 0) {
    return (
      <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white">Notifications</h3>
          <span className="text-[11px] text-gray-500">{notifications.length} sent</span>
        </div>

        {guestEmail || guestPhone ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 mb-3">
              No notifications sent yet. Send a confirmation message:
            </p>
            <div className="flex flex-wrap gap-2">
              {guestEmail && (
                <button
                  onClick={() => handleSendConfirmation("email")}
                  disabled={sending}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#333] text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55] transition-colors disabled:opacity-50"
                  style={{ borderColor: sending ? undefined : undefined }}
                >
                  Send Email
                </button>
              )}
              {guestPhone && (
                <button
                  onClick={() => handleSendConfirmation("sms")}
                  disabled={sending}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#333] text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55] transition-colors disabled:opacity-50"
                >
                  Send SMS
                </button>
              )}
              {guestPhone && (
                <button
                  onClick={() => handleSendConfirmation("whatsapp")}
                  disabled={sending}
                  className="px-3 py-1.5 text-xs rounded-lg border border-[#333] text-gray-300 hover:border-emerald-500 hover:text-emerald-400 transition-colors disabled:opacity-50"
                >
                  Send WhatsApp
                </button>
              )}
            </div>
            {sendResult && (
              <p className="text-xs mt-2" style={{ color: sendResult.includes("Failed") ? "#f87171" : "#34d399" }}>
                {sendResult}
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-gray-500">No contact information available for this guest.</p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-white">Notifications</h3>
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="p-1 rounded hover:bg-[#1a1a1a] transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-gray-500 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <span className="text-[11px]" style={{ color: accentColor }}>
          {notifications.length} sent
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-3 p-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Sending Controls */}
      {(guestEmail || guestPhone) && (
        <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b border-[#2a2a2a]">
          {guestEmail && (
            <button
              onClick={() => handleSendConfirmation("email")}
              disabled={sending}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#333] text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55] transition-colors disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send Confirmation Email"}
            </button>
          )}
          {guestPhone && (
            <button
              onClick={() => handleSendConfirmation("sms")}
              disabled={sending}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#333] text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55] transition-colors disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send SMS"}
            </button>
          )}
          {guestPhone && (
            <button
              onClick={() => handleSendConfirmation("whatsapp")}
              disabled={sending}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#333] text-gray-300 hover:border-emerald-500 hover:text-emerald-400 transition-colors disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send WhatsApp"}
            </button>
          )}
        </div>
      )}

      {/* Send Result */}
      {sendResult && (
        <div
          className={`mb-3 p-2 rounded text-xs ${
            sendResult.includes("Failed") || sendResult.includes("error")
              ? "bg-red-500/10 text-red-400"
              : "bg-emerald-500/10 text-emerald-400"
          }`}
        >
          {sendResult}
        </div>
      )}

      {/* Notification List */}
      {loading && notifications.length === 0 ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 text-gray-500 animate-spin" />
        </div>
      ) : (
        <div className="space-y-1.5">
          {notifications.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-[#2a2a2a] bg-[#0d0d0d] overflow-hidden"
            >
              {/* Summary Row */}
              <button
                onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                className="w-full flex items-center justify-between p-3 hover:bg-[#1a1a1a] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ChannelBadge channel={item.channel} />
                  <span className="text-xs text-gray-300 truncate">{item.message_type}</span>
                  <span className="text-[11px] text-gray-500 truncate hidden sm:inline">
                    {item.recipient}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <StatusBadge status={item.status} />
                  <span className="text-[10px] text-gray-500">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </span>
                </div>
              </button>

              {/* Expanded Detail */}
              {expandedId === item.id && (
                <div className="px-3 pb-3 space-y-2 border-t border-[#2a2a2a] pt-2">
                  {/* Body Preview */}
                  {item.rendered_subject && (
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase">Subject</span>
                      <p className="text-xs text-gray-300 mt-0.5">{item.rendered_subject}</p>
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] text-gray-500 uppercase">Body Preview</span>
                    <p className="text-xs text-gray-300 mt-0.5 whitespace-pre-wrap line-clamp-4">
                      {item.rendered_body}
                    </p>
                    <button
                      onClick={() => setPreviewItem(item)}
                      className="text-[10px] mt-1 hover:underline"
                      style={{ color: accentColor }}
                    >
                      Show Full Message
                    </button>
                  </div>

                  {/* Metadata */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-500 pt-1">
                    {item.provider && <span>Provider: {item.provider}</span>}
                    {item.provider_message_id && (
                      <span className="truncate">Msg ID: {item.provider_message_id}</span>
                    )}
                    {item.retry_count > 0 && <span>Retries: {item.retry_count}/{item.max_retries}</span>}
                    {item.sent_at && (
                      <span>
                        Sent: {new Date(item.sent_at).toLocaleString()}
                      </span>
                    )}
                    {item.delivered_at && (
                      <span>
                        Delivered: {new Date(item.delivered_at).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {/* Error */}
                  {item.error_message && (
                    <div className="p-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400">
                      {item.error_code && <strong>[{item.error_code}] </strong>}
                      {item.error_message}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    {(item.status === "failed" || item.status === "provider_unavailable") && (
                      <button
                        onClick={() => handleResend(item)}
                        disabled={sending}
                        className="px-3 py-1 text-[10px] rounded border border-[#333] text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55] transition-colors disabled:opacity-50"
                      >
                        {sending ? "Sending..." : "Resend"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Full Message Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-lg bg-[#1a1a1a] rounded-lg border border-[#333] max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#333] p-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <ChannelBadge channel={previewItem.channel} />
                <span className="text-sm font-medium text-white">{previewItem.message_type}</span>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="p-4">
              {previewItem.rendered_subject && (
                <div className="mb-3">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">Subject</span>
                  <p className="text-sm text-white mt-1">{previewItem.rendered_subject}</p>
                </div>
              )}
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider">Message Body</span>
                <p className="text-sm text-gray-200 mt-1 whitespace-pre-wrap">
                  {previewItem.rendered_body}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#333] flex items-center justify-between text-[11px] text-gray-500">
                <span>To: {previewItem.recipient}</span>
                <StatusBadge status={previewItem.status} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}