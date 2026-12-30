"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { codeReview } from "@/lib/api/serverRequests";
import { ChatMessage } from "@/types/learners/codeReview";
import { dateTime } from "@/lib/format";

const POLL_MS = 8000; // new messages show up within a few seconds

// The chat for one submission. The same component serves the learner and the mentor.
export default function SubmissionChat({
  submissionId,
}: {
  submissionId: string;
}) {
  const [messageResult, setMessageResult] = useState<{
    submissionId: string;
    messages: ChatMessage[];
  } | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const activeSubmissionId = useRef<string | null>(null);
  const loading = messageResult?.submissionId !== submissionId;
  const messages =
    messageResult?.submissionId === submissionId ? messageResult.messages : [];

  const load = useCallback(
    (targetId: string) =>
      codeReview
        .getMessages(targetId)
        .then((res) => {
          if (activeSubmissionId.current === targetId)
            setMessageResult({ submissionId: targetId, messages: res.data });
        })
        .catch(() => {
          if (activeSubmissionId.current === targetId)
            setMessageResult((current) =>
              current?.submissionId === targetId
                ? current
                : { submissionId: targetId, messages: [] },
            );
        }),
    [],
  );

  useEffect(() => {
    activeSubmissionId.current = submissionId;
    void load(submissionId);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(submissionId);
    }, POLL_MS);
    return () => {
      clearInterval(timer);
      if (activeSubmissionId.current === submissionId)
        activeSubmissionId.current = null;
    };
  }, [load, submissionId]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    try {
      await codeReview.sendMessage(submissionId, body);
      setText("");
      await load(submissionId);
    } catch {
      setError(
        "Could not send. You may be sending too fast, so wait a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-md border border-line">
      <div
        ref={listRef}
        className="h-80 space-y-3 overflow-y-auto bg-paper p-4"
      >
        {loading && <p className="text-muted">Loading...</p>}
        {!loading && messages.length === 0 && (
          <p className="text-muted">
            No messages yet. Say hello and ask your question.
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.is_mine ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-3.5 py-2.5 ${
                m.is_mine ? "bg-brand text-white" : "bg-surface"
              }`}
            >
              {!m.is_mine && (
                <div className="mb-0.5 text-sm font-semibold">
                  {m.sender_name}
                </div>
              )}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              {m.created_at && (
                <div
                  className={`mt-1 text-xs ${m.is_mine ? "text-white/80" : "text-muted"}`}
                >
                  {dateTime(m.created_at)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={send}
        className="flex gap-2 border-t border-line bg-surface p-3"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          aria-label="Message"
          placeholder="Write a message..."
          className="input min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="btn btn-primary"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
      {error && <p className="px-3 pb-3 text-sm text-fail">{error}</p>}
    </div>
  );
}
