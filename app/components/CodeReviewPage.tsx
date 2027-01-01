"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { codeReview } from "@/lib/api/serverRequests";
import SubmissionChat from "@/app/components/SubmissionChat";
import SubmittedWork from "@/app/components/SubmittedWork";
import { isWebKind, WEB_LABEL } from "@/lib/webPreview";
import CallButtons from "@/app/components/CallButtons";
import { MySubmission, MySubmissionDetail } from "@/types/learners/codeReview";
import SubmissionList, { Pager } from "./SubmissionList";
import { Empty, Loading, Notice, PageHeader } from "./ui";
import { cap, dateTime } from "@/lib/format";

function Detail({ submissionId }: { submissionId: string }) {
  const [submission, setSubmission] = useState<MySubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    codeReview
      .getOne(submissionId)
      .then((res) => {
        if (!cancelled) setSubmission(res.data);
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

  return (
    <div className="card space-y-8 p-5 sm:p-7">
      <header>
        <h2 className="text-2xl font-bold tracking-tight">
          {submission.exercise_name}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span className="badge badge-plain">
            {isWebKind(submission.test_mode)
              ? WEB_LABEL[submission.test_mode]
              : submission.test_mode === "sql"
                ? "SQL"
                : cap(submission.language)}
          </span>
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
            <span className="badge badge-brand">Reviewed by your mentor</span>
          )}
          {submission.submitted_at && (
            <span>{dateTime(submission.submitted_at)}</span>
          )}
        </div>
      </header>

      <section>
        <h3 className="mb-2 text-lg font-bold">
          Mentor feedback
          {submission.mentor_name ? (
            <span className="font-normal text-muted">
              {" "}
              from {submission.mentor_name}
            </span>
          ) : null}
        </h3>
        {submission.mentor_comment ? (
          <p className="max-w-[75ch] whitespace-pre-wrap rounded-md bg-marker p-4 text-lg leading-snug">
            {submission.mentor_comment}
          </p>
        ) : (
          <p className="text-muted">
            {submission.reviewed_at
              ? "Your mentor reviewed this without leaving a note."
              : "Your mentor hasn't reviewed this yet."}
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-lg font-bold">Your code</h3>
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
              <li key={t.test_id} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`badge ${t.passed ? "badge-pass" : "badge-fail"}`}
                  >
                    {t.passed ? "Passed" : "Failed"}
                  </span>
                  Test {i + 1}
                  {t.is_hidden && (
                    <span className="text-sm text-muted">hidden</span>
                  )}
                </div>
                {!t.passed && !t.is_hidden && (
                  <div className="mt-2 space-y-1 font-mono text-sm">
                    {submission.test_mode !== "sql" && (
                      <div>Got: {t.actual_output || "(nothing)"}</div>
                    )}
                    {t.stderr && (
                      <pre className="whitespace-pre-wrap text-fail">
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
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-lg font-bold">AI feedback</h3>
        {aiNote ? (
          <p className="max-w-[75ch] whitespace-pre-wrap rounded-md bg-paper p-4 leading-relaxed">
            {aiNote}
          </p>
        ) : (
          <p className="text-muted">No AI feedback for this submission.</p>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-lg font-bold">
          Talk to {submission.mentor_name ?? "your mentor"}
        </h3>
        {submission.call ? (
          <>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setChatOpen((o) => !o)}
                className="btn btn-primary"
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
          <p className="text-muted">
            You&apos;re no longer in this mentor&apos;s group, so chat and calls
            are closed. Your code and feedback stay here.
          </p>
        )}
      </section>
    </div>
  );
}

export default function CodeReviewPage() {
  const [rows, setRows] = useState<MySubmission[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    codeReview
      .getMine(page)
      .then((res) => {
        if (cancelled) return;
        setError("");
        setRows(res.data);
        setHasNext(res.pagination.has_next);
        setHasPrev(res.pagination.has_prev);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load your submissions.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <>
      <PageHeader title="Code review">
        Your submitted code, the feedback on it, and a way to reach your mentor.
      </PageHeader>

      {error && <Notice kind="error">{error}</Notice>}
      {loading && <Loading />}
      {!loading && !error && rows.length === 0 && (
        <Empty
          action={
            <Link href="/dashboard/exercises" className="btn btn-primary">
              See exercises
            </Link>
          }
        >
          Nothing to review yet. Submit an exercise and it shows up here.
        </Empty>
      )}

      {rows.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <section aria-label="Your submissions">
            <SubmissionList
              rows={rows.map((row) => ({ ...row, title: row.exercise_name }))}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <Pager
              page={page}
              hasPrev={hasPrev}
              hasNext={hasNext}
              onChange={(next) => {
                setLoading(true);
                setPage(next);
              }}
            />
          </section>

          <section
            id="submission-detail"
            aria-label="Submission"
            className="scroll-mt-20"
          >
            {selectedId ? (
              <Detail key={selectedId} submissionId={selectedId} />
            ) : (
              <Empty>
                Pick a submission to see your code and the feedback.
              </Empty>
            )}
          </section>
        </div>
      )}
    </>
  );
}
