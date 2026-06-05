"use client";

import type { BookingSummary } from "@venue/contracts";
import { ClassPlanSummary } from "@venue/ui";
import { useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
type Status = "idle" | "sending";

export function ConciergeClient() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [input, setInput] = useState("");

  async function send(text: string) {
    if (!text.trim() || status === "sending") return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setStatus("sending");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chatId: "demo", message: text }),
      });
      const data = (await res.json()) as { reply: string; summary: BookingSummary };
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      setSummary(data.summary);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong — retry?" }]);
    } finally {
      setStatus("idle");
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_360px]">
      <section className="flex min-h-[60vh] flex-col rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex-1 space-y-3 overflow-y-auto" role="log" aria-live="polite">
          {messages.length === 0 ? (
            <div className="text-sm text-zinc-500">
              <p className="mb-3">
                Tell me about your graduation — I&apos;ll build the whole package.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="chip"
                  onClick={() => send("Liceu, 150 graduates, expert outdoor")}
                >
                  Book my whole promotion
                </button>
                <button className="chip" onClick={() => send("Personalize my cap")}>
                  Personalize my cap
                </button>
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
                <span
                  className={
                    "inline-block rounded-2xl px-3 py-2 text-sm " +
                    (m.role === "user" ? "bg-zinc-900 text-white" : "bg-zinc-100")
                  }
                >
                  {m.content}
                </span>
              </div>
            ))
          )}
          {status === "sending" ? <div className="text-xs text-zinc-400">thinking…</div> : null}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            placeholder="e.g. Liceu, 180 graduates, VIP outdoor + banquet"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={status === "sending"}
          />
          <button
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white"
            disabled={status === "sending"}
          >
            Send
          </button>
        </form>
      </section>
      <aside>
        {summary ? (
          <ClassPlanSummary summary={summary} locale="en" />
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-400">
            Your class plan will build here.
          </div>
        )}
      </aside>
    </div>
  );
}
