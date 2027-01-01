"use client";

import { useEffect, useState } from "react";
import {
  sqlRequest,
  type Expected,
  type NamedTable,
  type SqlAnswer,
} from "@/lib/sql";
import SqlEditor from "./SqlEditor";
import { SqlGoal, SqlGrid, SqlTableList } from "./SqlTables";
import { Loading, Notice } from "./ui";

type Tried = SqlAnswer & { passed: boolean; note: string };
type Submission = {
  is_completed: boolean;
  score: number | null;
  feedback: string | null;
  test_results: { passed: boolean; is_hidden: boolean; stderr?: string }[];
};

function Outcome({ tried, expected }: { tried: Tried; expected: Expected }) {
  if (tried.error) return <Notice kind="error">{tried.error}</Notice>;
  return (
    <div className="space-y-4">
      <Notice kind={tried.passed ? "success" : "error"}>
        {tried.passed
          ? "That matches what is asked. Submit it to have it checked."
          : tried.note}
      </Notice>
      {"tables" in expected ? (
        <SqlTableList tables={tried.tables} />
      ) : (
        tried.result && <SqlGrid table={tried.result} />
      )}
    </div>
  );
}

/**
 * Everything an SQL exercise needs on one page: the task, the tables, the query and its result.
 * Queries run on the server, on a fresh copy of the tables each time.
 */
export default function SqlExercise({
  exerciseId,
  starterCode = "",
  hasHiddenRows,
  solved,
  onSolved,
  children,
}: {
  exerciseId: string;
  starterCode?: string;
  hasHiddenRows: boolean;
  solved: boolean;
  onSolved: () => void;
  children: React.ReactNode; // the task
}) {
  const draftKey = `folio-draft-${exerciseId}`;
  const [query, setQuery] = useState(() => {
    try {
      return localStorage.getItem(draftKey) ?? starterCode;
    } catch {
      return starterCode;
    }
  });
  const [page, setPage] = useState<{
    tables: NamedTable[];
    expected: Expected;
  } | null>(null);
  const [pageError, setPageError] = useState("");
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [error, setError] = useState("");
  const [tried, setTried] = useState<Tried | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);

  useEffect(() => {
    let current = true;
    sqlRequest<{ data: { tables: NamedTable[]; expected: Expected } }>(
      `/api/submit/sql/${exerciseId}`,
    ).then(
      ({ data }) => current && setPage(data),
      (err: Error) => current && setPageError(err.message),
    );
    return () => {
      current = false;
    };
  }, [exerciseId]);

  function change(next: string) {
    setQuery(next);
    try {
      localStorage.setItem(draftKey, next);
    } catch {}
  }

  async function act(kind: "run" | "submit", work: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setError("");
    setTried(null);
    setSubmission(null);
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const run = () =>
    act("run", async () => {
      const { data } = await sqlRequest<{ data: Tried }>(
        `/api/submit/sql/${exerciseId}`,
        { code: query },
      );
      setTried(data);
    });

  const submit = () =>
    act("submit", async () => {
      const data = await sqlRequest<{ submission: Submission }>(
        `/api/submit/post_exercise/${exerciseId}`,
        { answer: query },
      );
      setSubmission(data.submission);
      if (data.submission.is_completed) onSolved();
    });

  // The server sends "Passed 1 of 2 tests." and, when it could be reached, the AI's note.
  const aiNote = submission?.feedback?.split("\n\n").slice(1).join("\n\n");
  const failed = submission?.test_results.filter((t) => !t.passed) ?? [];

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-8">
        {children}
        {pageError && <Notice kind="error">{pageError}</Notice>}
        {!page && !pageError && <Loading>Loading the tables...</Loading>}
        {page && (
          <>
            <section>
              <h2 className="mb-3 text-lg font-bold">Tables</h2>
              <SqlTableList tables={page.tables} />
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-bold">
                {"tables" in page.expected
                  ? "How the tables should look afterwards"
                  : "What your query should return"}
              </h2>
              <SqlGoal expected={page.expected} />
              {hasHiddenRows && (
                <p className="text-sm text-muted">
                  When you submit, Folio also tries your query on rows you
                  can&apos;t see here.
                </p>
              )}
            </section>
          </>
        )}
      </div>

      <div className="space-y-5 lg:sticky lg:top-6">
        <SqlEditor
          label="Your query"
          value={query}
          onChange={change}
          onRun={run}
          className="h-[45vh]"
          right={
            <>
              <button
                type="button"
                onClick={run}
                disabled={busy !== null || !query.trim()}
                title="Ctrl+Enter"
                className="min-h-9 rounded-md border border-white/30 px-5 font-semibold hover:border-white disabled:opacity-60"
              >
                {busy === "run" ? "Running..." : "Run"}
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={busy !== null || solved || !query.trim()}
                className="min-h-9 rounded-md bg-marker px-4 font-semibold text-ink hover:bg-marker/90 disabled:opacity-60"
              >
                {solved
                  ? "Solved"
                  : busy === "submit"
                    ? "Checking..."
                    : "Submit"}
              </button>
            </>
          }
        />
        <div aria-live="polite" className="space-y-4">
          {error && <Notice kind="error">{error}</Notice>}
          {tried && page && <Outcome tried={tried} expected={page.expected} />}
          {submission && (
            <section className="card p-5">
              <p className="flex flex-wrap gap-2">
                <span
                  className={`badge ${submission.is_completed ? "badge-pass" : "badge-fail"}`}
                >
                  {submission.is_completed ? "Passed" : "Not passed yet"}
                </span>
                {submission.is_completed && (
                  <span className="badge badge-plain">
                    +{submission.score ?? 0} XP
                  </span>
                )}
              </p>
              {failed.map((test, i) => (
                <p key={i} className="mt-3">
                  {test.is_hidden
                    ? "It doesn't give the right answer on the hidden rows. Make sure it works for any rows, not only the ones you can see."
                    : test.stderr}
                </p>
              ))}
              {aiNote && (
                <>
                  <h2 className="mt-4 font-bold">AI feedback</h2>
                  <p className="mt-1 max-w-[70ch] whitespace-pre-wrap leading-relaxed">
                    {aiNote}
                  </p>
                </>
              )}
              <p className="mt-4 text-sm text-muted">
                Your mentor can read your query and review it too.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
