"use client";

import { useEffect, useState } from "react";
import SubmissionDetail from "../components/Submissiondetail";
import SubmissionList, { Pager } from "@/app/components/SubmissionList";
import { Empty, Loading, Notice, PageHeader } from "@/app/components/ui";
import { mentorSubmittedExercise } from "@/lib/api/serverRequests";
import {
  SubmissionFilter,
  SubmittedExercise,
  SubmissionPagination,
} from "@/types/mentors/menteeSubmission";

const filters: { id: SubmissionFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "To review" },
  { id: "fail", label: "Tests failing" },
  { id: "done", label: "Done" },
];

export default function Submission() {
  const [filter, setFilter] = useState<SubmissionFilter>("all");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<SubmittedExercise[]>([]);
  const [pagination, setPagination] = useState<SubmissionPagination | null>(
    null,
  );
  const [counts, setCounts] = useState<Record<SubmissionFilter, number>>({
    all: 0,
    pending: 0,
    fail: 0,
    done: 0,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0); // bump to reload after a review
  const requestKey = `${filter}:${page}:${refresh}`;
  const [loadResult, setLoadResult] = useState<{
    key: string;
    error?: string;
  } | null>(null);
  const loading = loadResult?.key !== requestKey;
  const error = loadResult?.key === requestKey ? (loadResult.error ?? "") : "";

  useEffect(() => {
    let cancelled = false;
    mentorSubmittedExercise
      .getAllSubmitted(filter, page)
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        setCounts(res.counts);
        setPagination(res.pagination);
        setLoadResult({ key: requestKey });
      })
      .catch(() => {
        if (!cancelled)
          setLoadResult({
            key: requestKey,
            error: "Could not load submissions.",
          });
      });
    return () => {
      cancelled = true;
    };
  }, [filter, page, refresh, requestKey]);

  function chooseFilter(next: SubmissionFilter) {
    setFilter(next);
    setPage(1);
    setSelectedId(null);
  }

  return (
    <>
      <PageHeader title="Submissions">
        {counts.pending === 0
          ? "Nothing is waiting for your review."
          : `${counts.pending} waiting for your review.`}
      </PageHeader>

      <div
        role="group"
        aria-label="Filter submissions"
        className="mb-6 flex flex-wrap gap-2"
      >
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => chooseFilter(f.id)}
            className={`btn ${filter === f.id ? "bg-mentor text-white" : "btn-secondary"}`}
          >
            {f.label}
            <span className="tabular-nums opacity-75">{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {error && <Notice kind="error">{error}</Notice>}
      {loading && rows.length === 0 && <Loading />}
      {!loading && !error && rows.length === 0 && (
        <Empty>
          {filter === "all"
            ? "No submissions yet. Your learners' work shows up here."
            : "Nothing here. Try another filter."}
        </Empty>
      )}

      {!error && rows.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <section aria-label="Submissions">
            <SubmissionList
              rows={rows.map((row) => ({
                ...row,
                title: row.user_name ?? "Unknown learner",
                subtitle: row.exercise_name,
              }))}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            {pagination && (
              <Pager
                page={pagination.page}
                pages={pagination.pages}
                hasPrev={pagination.has_prev}
                hasNext={pagination.has_next}
                onChange={setPage}
              />
            )}
          </section>

          <section
            id="submission-detail"
            aria-label="Submission"
            className="scroll-mt-20"
          >
            {selectedId ? (
              <SubmissionDetail
                key={selectedId}
                submissionId={selectedId}
                onReviewed={() => setRefresh((n) => n + 1)}
              />
            ) : (
              <Empty>Pick a submission to see the code and test results.</Empty>
            )}
          </section>
        </div>
      )}
    </>
  );
}
