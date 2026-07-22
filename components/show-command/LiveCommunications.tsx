"use client";

import { useState, useEffect, useCallback } from "react";
import { IntercomRepository, type IntercomMessageRow } from "@/lib/repositories/show-command-repository";

interface LiveCommunicationsProps {
  venueId?: string;
  organizationId?: string;
  supabase?: any;
}

export function LiveCommunications({ venueId, organizationId, supabase }: LiveCommunicationsProps) {
  const [messages, setMessages] = useState<IntercomMessageRow[]>([]);
  const [inputText, setInputText] = useState("");
  const [senderRole, setSenderRole] = useState("Show Control");
  const [recipientRole, setRecipientRole] = useState("all");
  const [isUrgent, setIsUrgent] = useState(false);
  const [loading, setLoading] = useState(false);

  // Initial load and Realtime subscription
  const loadMessages = useCallback(async () => {
    if (!venueId || !supabase) return;
    const data = await IntercomRepository.list(supabase, venueId);
    if (data && data.length > 0) setMessages(data);
  }, [venueId, supabase]);

  useEffect(() => {
    if (!venueId || !supabase) return;
    loadMessages();

    const channel = supabase
      .channel(`intercom-${venueId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "intercom_messages", filter: `venue_id=eq.${venueId}` },
        (payload: any) => {
          if (payload.new) {
            setMessages((prev) => [...prev, payload.new as IntercomMessageRow]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [venueId, supabase, loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    if (venueId && organizationId && supabase) {
      setLoading(true);
      try {
        await IntercomRepository.send(supabase, {
          organization_id: organizationId,
          venue_id: venueId,
          sender_name: "Show Manager",
          sender_role: senderRole,
          recipient_role: recipientRole,
          message_text: inputText,
          is_urgent: isUrgent,
          table_number: null,
          reservation_ref: null,
        });
        setInputText("");
        setIsUrgent(false);
      } catch (err) {
        console.error("Failed to send intercom message:", err);
      } finally {
        setLoading(false);
      }
    } else {
      // Local fallback
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          organization_id: "demo",
          venue_id: venueId || "demo",
          sender_name: "Show Control",
          sender_role: senderRole,
          recipient_role: recipientRole,
          message_text: inputText,
          is_urgent: isUrgent,
          table_number: null,
          reservation_ref: null,
          created_at: new Date().toISOString(),
        },
      ]);
      setInputText("");
      setIsUrgent(false);
    }
  };

  return (
    <div className="bg-[#121417] border border-[#ffffff0d] rounded-xl p-5 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Live Control Room Intercom</h3>
          <p className="text-[10px] text-gray-400">Real-time stage broadcast to DJ booth, stage team & floor managers</p>
        </div>
        <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-[#57c98a]/20 text-[#57c98a]">
          ● INTERCOM LIVE
        </span>
      </div>

      {/* Messages Feed */}
      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="text-center py-6 text-xs text-gray-500 font-mono">No intercom messages broadcasted yet.</div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-3 rounded-lg border text-xs ${
                msg.is_urgent
                  ? "bg-red-500/10 border-red-500/30 text-white shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                  : "bg-[#16181b] border-[#ffffff0a] text-gray-200"
              }`}
            >
              <div className="flex items-center justify-between mb-1 text-[10px]">
                <span className="font-bold text-[#d8aa55]">
                  {msg.sender_name} ({msg.sender_role}) → {msg.recipient_role.toUpperCase()}
                </span>
                <span className="text-gray-500 font-mono">
                  {new Date(msg.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <p className="text-xs">{msg.message_text}</p>
            </div>
          ))
        )}
      </div>

      {/* Send Form */}
      <form onSubmit={handleSend} className="space-y-2 pt-2 border-t border-[#ffffff0a]">
        <div className="grid grid-cols-2 gap-2 text-[10px]">
          <select
            value={recipientRole}
            onChange={(e) => setRecipientRole(e.target.value)}
            className="bg-[#1a1c1e] border border-[#333] rounded px-2 py-1 text-gray-300"
          >
            <option value="all">Target: All Venue Staff</option>
            <option value="dj">Target: DJ Booth</option>
            <option value="show_manager">Target: Show Manager</option>
            <option value="floor_manager">Target: Floor Manager</option>
            <option value="champagne_team">Target: Champagne Team</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type operational alert or note to stage..."
            className="flex-1 bg-[#1a1c1e] border border-[#333] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d8aa55]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-[#d8aa55] text-black font-bold text-xs uppercase tracking-wider hover:bg-[#e8ba65] transition-colors shrink-0"
          >
            Broadcast
          </button>
        </div>

        <label className="flex items-center gap-2 text-[10px] text-gray-400 cursor-pointer">
          <input
            type="checkbox"
            checked={isUrgent}
            onChange={(e) => setIsUrgent(e.target.checked)}
            className="rounded bg-black border-gray-700 text-[#d8aa55]"
          />
          <span className="text-red-400 font-semibold">Mark as High Priority Urgent Alert</span>
        </label>
      </form>
    </div>
  );
}
