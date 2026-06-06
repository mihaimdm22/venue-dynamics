"use client";

import { useChat } from "@ai-sdk/react";
import { ClassPlanSummary } from "@venue/ui";
import { DefaultChatTransport } from "ai";
import { useState } from "react";

import { latestCartSummary, messageText } from "@/lib/cart-stream";

const CHAT_ID = "demo";

// Stable transport: streams from the concierge route and threads the chat id as `chatId`.
const transport = new DefaultChatTransport({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ id, messages }) => ({ body: { chatId: id, messages } }),
});

export function ConciergeClient() {
  const { messages, sendMessage, status } = useChat({ id: CHAT_ID, transport });
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";
  const summary = latestCartSummary(messages);

  function submit(text: string) {
    if (!text.trim() || busy) return;
    void sendMessage({ text });
    setInput("");
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_360px]">
      <section className="flex min-h-[60vh] flex-col rounded-[var(--apg-radius-lg)] border border-[var(--apg-slate-200)] bg-white p-5 shadow-[var(--apg-shadow-md)]">
        <div className="flex-1 space-y-3 overflow-y-auto" role="log" aria-live="polite">
          {messages.length === 0 ? (
            <div className="text-sm text-[var(--apg-slate-500)]">
              <p className="mb-3">
                Tell me about your graduation — I&apos;ll build the whole package.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="chip"
                  onClick={() => submit("Liceu, 150 graduates, expert outdoor")}
                >
                  Book my whole promotion
                </button>
                <button className="chip" onClick={() => submit("Personalize my cap")}>
                  Personalize my cap
                </button>
              </div>
            </div>
          ) : (
            messages.map((m) => {
              const text = messageText(m);
              if (!text) return null;
              return (
                <div key={m.id} className={m.role === "user" ? "text-right" : "text-left"}>
                  <span
                    className={
                      "inline-block rounded-2xl px-3 py-2 text-sm " +
                      (m.role === "user"
                        ? "bg-[var(--apg-violet)] text-white"
                        : "bg-[var(--apg-slate-100)] text-[var(--apg-ink)]")
                    }
                  >
                    {text}
                  </span>
                </div>
              );
            })
          )}
          {busy ? <div className="text-xs text-[var(--apg-slate-400)]">thinking…</div> : null}
          {status === "error" ? (
            <div className="text-xs text-[var(--apg-coral)]">Something went wrong — try again.</div>
          ) : null}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <input
            className="flex-1 rounded-[var(--apg-radius-md)] border border-[var(--apg-slate-200)] px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-[var(--apg-violet-soft)] focus-visible:outline-none"
            placeholder="e.g. Liceu, 180 graduates, VIP outdoor + banquet"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <button
            className="rounded-[var(--apg-radius-md)] bg-[var(--apg-violet)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--apg-violet-strong)] disabled:opacity-60"
            disabled={busy}
          >
            Send
          </button>
        </form>
      </section>
      <aside>
        {summary ? (
          <ClassPlanSummary summary={summary} locale="en" />
        ) : (
          <div className="rounded-[var(--apg-radius-lg)] border border-dashed border-[var(--apg-slate-300)] p-6 text-center text-sm text-[var(--apg-slate-400)]">
            Your class plan will build here.
          </div>
        )}
      </aside>
    </div>
  );
}
