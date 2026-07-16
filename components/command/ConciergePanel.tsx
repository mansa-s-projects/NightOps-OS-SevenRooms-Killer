"use client";

import { useCallback, useRef, useState } from "react";
import { Sparkles, Send, Loader2 } from "lucide-react";

type ChatRole = "system" | "user" | "assistant";
interface ChatMessage {
  role: ChatRole;
  content: string;
}

const SUGGESTIONS = [
  "Summarize tonight's VIP arrivals and any gaps.",
  "Which tables are at risk of double-booking?",
  "Draft a floor-host brief for the next 2 hours.",
  "Flag any staffing shortfalls and suggest fixes.",
];

export function ConciergePanel({ accent = "#d8aa55" }: { accent?: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    });
  }, []);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    setError("");
    const next: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setStreaming(true);

    // Placeholder assistant message we will stream tokens into.
    const assistantIndex = next.length; // index after user message
    setMessages((m) => [...m, { role: "assistant", content: "" }]);
    scrollToBottom();

    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        // OpenRouter SSE frames are `data: {json}\n\n`. Parse incrementally.
        const frames = buffer.split("\n\n");
        buffer = frames.pop() || "";
        for (const frame of frames) {
          const line = frame.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload);
            const token: string = json.choices?.[0]?.delta?.content || "";
            if (token) {
              setMessages((m) => {
                const copy = [...m];
                copy[assistantIndex] = {
                  role: "assistant",
                  content: copy[assistantIndex].content + token,
                };
                return copy;
              });
              scrollToBottom();
            }
          } catch {
            /* ignore partial/non-JSON frames */
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Concierge error.";
      setMessages((m) => {
        const copy = [...m];
        copy[assistantIndex] = {
          role: "assistant",
          content: `⚠️ ${msg}`,
        };
        return copy;
      });
      setError(msg);
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-white/8 bg-[#0b0d0e]">
      <div className="flex items-center gap-2 border-b border-white/8 px-4 py-3">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={{ background: `${accent}1a`, color: accent }}
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-white">NightOps Concierge</h3>
          <p className="text-[10px] uppercase tracking-[0.18em] text-gray-500">
            AI Operations Assistant
          </p>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <div className="text-sm text-gray-500">
            Ask about guests, reservations, staffing, incidents, or revenue. Try:
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-[#d8aa55] text-black"
                  : "border border-white/8 bg-[#14171a] text-gray-200"
              }`}
            >
              {m.content || (streaming && i === messages.length - 1 ? "…" : "")}
            </div>
          </div>
        ))}
      </div>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              disabled={streaming}
              className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-gray-300 hover:border-[#d8aa55]/50 hover:text-[#d8aa55] disabled:opacity-40"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-white/8 px-3 py-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={streaming}
          placeholder="Ask the concierge…"
          className="h-10 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-white placeholder-gray-600 outline-none focus:border-[#d8aa55]/50"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ background: accent, color: "#000" }}
        >
          {streaming ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>

      {error && (
        <div className="px-4 pb-3 text-[11px] text-red-400">⚠️ {error}</div>
      )}
    </div>
  );
}
