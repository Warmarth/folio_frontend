"use client";

import { useRef, useState } from "react";
import WebEditor from "./WebEditor";
import { Notice } from "./ui";
import {
  parseFiles,
  STARTERS,
  WEB_LABEL,
  type WebFiles,
  type WebKind,
} from "@/lib/webPreview";

type Result = {
  is_completed: boolean;
  score: number | null;
  feedback: string | null;
};

/** Where a learner builds the page an exercise asks for. The AI checks it, then the mentor. */
export default function WebExercise({
  exerciseId,
  kind,
  starterCode,
  solved,
  onSolved,
}: {
  exerciseId: string;
  kind: WebKind;
  starterCode?: string;
  solved: boolean;
  onSolved: () => void;
}) {
  const draftKey = `folio-draft-${exerciseId}`;
  const starter = parseFiles(kind, starterCode) ?? STARTERS[kind];
  const [first] = useState<WebFiles>(() => {
    try {
      return parseFiles(kind, localStorage.getItem(draftKey)) ?? starter;
    } catch {
      return starter;
    }
  });
  const latest = useRef(first);
  const checkRef = useRef<(() => Promise<boolean>) | null>(null);
  const [start, setStart] = useState({ version: 0, files: first });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  function save(files: WebFiles) {
    latest.current = files;
    try {
      localStorage.setItem(draftKey, JSON.stringify(files));
    } catch {}
  }

  function reset() {
    if (
      !window.confirm(
        "Go back to the starter files? Your current code will be lost.",
      )
    )
      return;
    save(starter);
    setStart(({ version }) => ({ version: version + 1, files: starter }));
  }

  async function submit() {
    setSubmitting(true);
    setError("");
    setResult(null);
    try {
      if (!(await checkRef.current?.())) {
        setError(
          "Not submitted: your TypeScript needs fixing first. The console says what is wrong.",
        );
        return;
      }
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/submit/post_exercise/${exerciseId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("access_token")}`,
          },
          body: JSON.stringify({ answer: JSON.stringify(latest.current) }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setResult(data.submission);
        if (data.submission.is_completed) onSolved();
      } else if (response.status === 401 || response.status === 422) {
        setError(
          "Your session has expired. Sign in again: your files are kept in this browser.",
        );
      } else {
        setError(data.message || "Could not submit. Try again.");
      }
    } catch {
      setError("Could not reach the server. Try again in a minute.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <WebEditor
        key={start.version}
        kind={kind}
        files={start.files}
        onChange={save}
        checkRef={checkRef}
        left={
          <>
            <span className="rounded border border-white/20 px-2 py-1">
              {WEB_LABEL[kind]}
            </span>
            <button
              type="button"
              onClick={reset}
              className="min-h-9 rounded px-3 text-white/80 hover:bg-white/10"
            >
              Reset
            </button>
          </>
        }
        right={
          <button
            type="button"
            onClick={submit}
            disabled={submitting || solved}
            className="min-h-9 rounded-md bg-marker px-4 font-semibold text-ink hover:bg-marker/90 disabled:opacity-60"
          >
            {solved ? "Solved" : submitting ? "Checking..." : "Submit"}
          </button>
        }
      />
      <div aria-live="polite" className="space-y-4">
        {error && <Notice kind="error">{error}</Notice>}
        {result && (
          <section className="card p-5">
            <p className="flex flex-wrap gap-2">
              <span
                className={`badge ${result.is_completed ? "badge-pass" : "badge-fail"}`}
              >
                {result.is_completed ? "Passed" : "Not passed yet"}
              </span>
              {result.is_completed && (
                <span className="badge badge-plain">
                  +{result.score ?? 0} XP
                </span>
              )}
            </p>
            <h2 className="mt-4 font-bold">AI feedback</h2>
            <p className="mt-1 max-w-[70ch] whitespace-pre-wrap leading-relaxed">
              {result.feedback}
            </p>
            <p className="mt-4 text-sm text-muted">
              Your mentor can open your page and review it too.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
