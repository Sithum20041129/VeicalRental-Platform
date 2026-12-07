"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Check, Loader2, MessageCircle, Send, X } from "lucide-react";
import { sendSupportChatMessageAction } from "@/server/actions/support-chat";

interface SentMessage {
  id: string;
  text: string;
  timeLabel: string;
}

export function SupportChatWidget({
  user,
}: {
  user: {
    name: string;
    email: string;
    phone?: string | null;
    role: string;
  } | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [senderName, setSenderName] = React.useState(user?.name ?? "");
  const [senderContact, setSenderContact] = React.useState(
    user?.phone || user?.email || ""
  );
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<SentMessage[]>([]);
  const listRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  // Hide inside Admin and Driver portals
  if (pathname.startsWith("/admin") || pathname.startsWith("/driver")) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    setError(null);

    const res = await sendSupportChatMessageAction({
      message: text,
      senderName: senderName.trim() || undefined,
      senderContact: senderContact.trim() || undefined,
      pagePath: pathname,
    });

    setSending(false);

    if (!res.ok) {
      setError(res.message);
      return;
    }

    const timeLabel = new Date(res.data.sentAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-${prev.length}`, text, timeLabel },
    ]);
    setDraft("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit(e);
    }
  }

  return (
    <div
      className={`fixed right-4 z-50 no-print sm:right-6 ${
        user ? "bottom-20 lg:bottom-6" : "bottom-5"
      }`}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Message RideFlow Support"
          className="mb-3 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_18px_45px_rgba(15,23,42,0.24)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-charcoal px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-charcoal">
                <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">
                  RideFlow Support
                </p>
                <p className="text-[11px] text-slate-300">
                  Direct to Admin on WhatsApp
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          {/* Optional Guest Contact Inputs */}
          {!user && (
            <div className="grid grid-cols-2 gap-2 border-b border-border bg-surface px-3.5 py-2.5">
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your name"
                aria-label="Your name"
                className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <input
                type="text"
                value={senderContact}
                onChange={(e) => setSenderContact(e.target.value)}
                placeholder="Phone or email"
                aria-label="Your phone or email"
                className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
            </div>
          )}

          {/* Sent Messages Area (No Automatic Bot Replies) */}
          <div
            ref={listRef}
            className="flex max-h-64 min-h-[160px] flex-col gap-2.5 overflow-y-auto bg-surface/60 p-4"
          >
            {messages.length === 0 ? (
              <p className="my-auto text-center text-xs leading-relaxed text-ink-muted">
                Write your question below. Your message is forwarded directly to
                our admin team on WhatsApp.
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="flex flex-col items-end">
                  <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-charcoal px-3.5 py-2 text-xs leading-relaxed text-white">
                    {m.text}
                  </div>
                  <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-ink-muted">
                    <Check className="h-3 w-3 text-emerald-600" strokeWidth={2} aria-hidden="true" />
                    <span>Sent · {m.timeLabel}</span>
                  </span>
                </div>
              ))
            )}
          </div>

          {error && (
            <div className="border-t border-red-200 bg-danger-bg px-3.5 py-2 text-xs font-medium text-danger">
              {error}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 border-t border-border bg-card p-3"
          >
            <textarea
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              aria-label="Type your message"
              maxLength={1000}
              className="max-h-24 flex-1 resize-none rounded-xl border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-card focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-charcoal transition-colors hover:bg-brand-hover disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? "Close support chat" : "Chat with support"}
          className="flex h-13 w-13 items-center justify-center rounded-full border-2 border-brand bg-charcoal p-3.5 text-brand shadow-[0_10px_28px_rgba(15,23,42,0.28)] transition-transform hover:scale-105 hover:bg-charcoal-muted"
        >
          {open ? (
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <MessageCircle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
