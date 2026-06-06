"use client";

import { useChat } from "@ai-sdk/react";
import { Button, Card, ClassPlanSummary, Input } from "@venue/ui";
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
      <Card className="flex min-h-[60vh] flex-col p-4">
        <div className="flex-1 space-y-3 overflow-y-auto" role="log" aria-live="polite">
          {messages.length === 0 ? (
            <div className="text-muted-foreground text-sm">
              <p className="mb-3">
                Tell me about your graduation — I&apos;ll build the whole package.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => submit("Liceu, 150 graduates, expert outdoor")}
                >
                  Book my whole promotion
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => submit("Personalize my cap")}
                >
                  Personalize my cap
                </Button>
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
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground")
                    }
                  >
                    {text}
                  </span>
                </div>
              );
            })
          )}
          {busy ? <div className="text-muted-foreground text-xs">thinking…</div> : null}
          {status === "error" ? (
            <div className="text-destructive text-xs">Something went wrong — try again.</div>
          ) : null}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <Input
            className="flex-1"
            placeholder="e.g. Liceu, 180 graduates, VIP outdoor + banquet"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
          />
          <Button type="submit" disabled={busy}>
            Send
          </Button>
        </form>
      </Card>
      <aside>
        {summary ? (
          <ClassPlanSummary summary={summary} locale="en" />
        ) : (
          <Card className="text-muted-foreground border-dashed p-6 text-center text-sm">
            Your class plan will build here.
          </Card>
        )}
      </aside>
    </div>
  );
}
