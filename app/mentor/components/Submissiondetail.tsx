"use client";

import { useEffect, useState } from "react";
import { mentorSubmittedExercise } from "@/lib/api/serverRequests";
import SubmissionChat from "@/app/components/SubmissionChat";
import SubmittedWork from "@/app/components/SubmittedWork";
import CallButtons from "@/app/components/CallButtons";
import { SubmissionDetailData } from "@/types/mentors/menteeSubmission";
import { Loading, Notice } from "@/app/components/ui";
import { dateTime } from "@/lib/format";
import SqlCheck from "./SqlCheck";
import { testLabels } from "@/lib/testLabels";

export default function SubmissionDetail({
  submissionId,
  onReviewed,
}: {
  submissionId: string;
  onReviewed: () => void;
}) {
  const [submission, setSubmission] = useState<SubmissionDetailData | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    mentorSubmittedExercise
      .getSubmission(submissionId)
      .then((res) => {
        if (cancelled) return;
        setSubmission(res.data);
        setComment(res.data.mentor_comment ?? "");
      })
      .catch(() => {
        if (!cancelled) setError("Could not load this submission.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  async function review() {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await mentorSubmittedExercise.reviewSubmission(
        submissionId,
        comment,
      );
      setSubmission(res.data);
      setSaved(true);
      onReviewed(); // refresh the list and the counts
    } catch {
      setError("Could not save your review. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading />;
  if (!submission)
    return <Notice kind="error">{error || "Submission not found."}</Notice>;

  // The server sends "Passed 3 of 4 tests." and, when available, the AI's note after a blank line.
  const [summary, ...noteParts] = (submission.feedback ?? "").split("\n\n");
  const tests = submission.test_results ?? [];
  // Without tests, all of it is the AI's.
  const aiNote = (
    tests.length > 0 ? noteParts.join("\n\n") : (submission.feedback ?? "")
  ).trim();
  const labels = testLabels(submission.test_mode);

  return (
    <div className="card space-y-8 p-5 sm:p-7">
      <header>
        <h2 className="text-2xl font-bold tracking-tight">
          {submission.user_name ?? "Unknown learner"}
        </h2>
        <p className="mt-1 text-lg text-muted">{submission.exercise_name}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span
            className={`badge ${submission.is_completed ? "badge-pass" : "badge-fail"}`}
          >
            {tests.length === 0
              ? submission.is_completed
                ? "Passed"
                : "Not passed"
              : submission.is_completed
                ? "Tests passed"
                : "Tests failing"}
          </span>
          {submission.reviewed_at && (
            <span className="badge badge-brand">Reviewed</span>
          )}
          {submission.submitted_at && (
            <span>{dateTime(submission.submitted_at)}</span>
          )}
        </div>
      </header>

      <section>
        <h3 className="mb-2 text-lg font-bold">Their work</h3>
        <SubmittedWork mode={submission.test_mode} answer={submission.answer} />
      </section>

      {tests.length > 0 && (
        <section>
          <h3 className="mb-2 text-lg font-bold">
            Tests{" "}
            {summary && (
              <span className="text-sm font-normal text-muted">{summary}</span>
            )}
          </h3>
          <ul className="divide-y divide-line rounded-md border border-line">
            {tests.map((t, i) => (
              <li key={t.test_id}>
                <details open={!t.passed}>
                  <summary className="flex min-h-12 items-center gap-2 px-4 py-2">
                    <span
                      className={`badge ${t.passed ? "badge-pass" : "badge-fail"}`}
                    >
                      {t.passed ? "Passed" : "Failed"}
                    </span>
                    <span>Test {t.number ?? i + 1}</span>
                    {t.is_hidden && (
                      <span className="text-sm text-muted">
                        hidden from the learner
                      </span>
                    )}
                  </summary>
                  {submission.test_mode === "sql" ? (
                    <SqlCheck test={t} />
                  ) : (
                    <div className="grid grid-cols-1 gap-3 bg-paper px-4 py-3 font-mono text-sm sm:grid-cols-3">
                      <div>
                        <div className="font-sans text-muted">
                          {labels.input}
                        </div>
                        <pre className="whitespace-pre-wrap">
                          {t.stdin || "(none)"}
                        </pre>
                      </div>
                      <div>
                        <div className="font-sans text-muted">
                          {labels.expected}
                        </div>
                        <pre className="whitespace-pre-wrap">
                          {t.expected_output}
                        </pre>
                      </div>
                      <div>
                        <div className="font-sans text-muted">
                          {labels.actual}
                        </div>
                        <pre className="whitespace-pre-wrap">
                          {t.actual_output || "(nothing)"}
                        </pre>
                      </div>
                      {t.printed && (
                        <div className="sm:col-span-3">
                          <div className="font-sans text-muted">
                            Also printed
                          </div>
                          <pre className="whitespace-pre-wrap">{t.printed}</pre>
                        </div>
                      )}
                      {t.stderr && (
                        <pre className="whitespace-pre-wrap text-fail sm:col-span-3">
                          {t.stderr}
                        </pre>
                      )}
                      {t.timed_out && (
                        <div className="font-sans text-warn">
                          Time limit reached
                        </div>
                      )}
                    </div>
                  )}
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      {aiNote && (
        <section>
          <h3 className="mb-2 text-lg font-bold">
            AI feedback the learner saw
          </h3>
          <p className="max-w-[75ch] whitespace-pre-wrap rounded-md bg-paper p-4 leading-relaxed">
            {aiNote}
          </p>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-lg font-bold">Your review</h3>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          aria-label="A note for the learner"
          placeholder="What should they fix or try next? (optional)"
          className="input resize-y"
        />
        <div className="mt-2 flex items-center gap-3">
          <button
            onClick={review}
            disabled={saving}
            className="btn btn-primary"
          >
            {saving
              ? "Saving..."
              : submission.reviewed_at
                ? "Update review"
                : "Mark as reviewed"}
          </button>
          {saved && (
            <span className="text-sm font-medium text-pass">Saved</span>
          )}
          {error && (
            <span className="text-sm font-medium text-fail">{error}</span>
          )}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-lg font-bold">
          Talk to {submission.user_name ?? "the learner"}
        </h3>
        {submission.call ? (
          <>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setChatOpen((o) => !o)}
                className="btn btn-secondary"
              >
                {chatOpen ? "Close chat" : "Chat"}
              </button>
              <CallButtons call={submission.call} />
            </div>
            {chatOpen && (
              <div className="mt-3">
                <SubmissionChat submissionId={submission.id} />
              </div>
            )}
          </>
        ) : (
          <p className="text-sm font-sans text-muted">
            This learner is no longer in your group, so chat and calls are
            closed.
          </p>
        )}
      </section>
    </div>
  );
}
