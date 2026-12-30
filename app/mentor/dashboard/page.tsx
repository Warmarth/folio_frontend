"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  me,
  mentorPerformance,
  mentorSubmittedExercise,
} from "@/lib/api/serverRequests";
import { MentorPerformanceData } from "@/types/mentors/performance";
import { SubmittedExercise } from "@/types/mentors/menteeSubmission";
import {
  Empty,
  Loading,
  Notice,
  PageHeader,
  Stats,
  TestsBadge,
} from "@/app/components/ui";
import { dateTime } from "@/lib/format";
import StatusBadge from "../components/StatusBadge";

export default function MentorDashboard() {
  const [data, setData] = useState<MentorPerformanceData | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedExercise[]>([]);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      mentorPerformance.get(),
      mentorSubmittedExercise.getAllSubmitted(),
    ])
      .then(([performance, submissions]) => {
        if (cancelled) return;
        setSubmitted(submissions.data ?? []);
        setData(performance.data);
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load your dashboard. Please refresh the page.");
      });
    me.getMe()
      .then((res) => {
        if (!cancelled) setNeedsProfile(!res.profile);
      })
      .catch((err) => console.error("Profile error:", err));
    return () => {
      cancelled = true;
    };
  }, []);

  const needHelp = data?.learner_rows.filter((l) => l.status !== "on_track");

  return (
    <>
      <PageHeader title="Home">
        What your learners sent in, and who needs you.
      </PageHeader>

      {needsProfile && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-marker p-5">
          <p className="font-semibold">
            Learners can&apos;t find you until you create your profile.
          </p>
          <Link
            href="/mentor"
            className="btn bg-ink text-white hover:bg-ink/85"
          >
            Create profile
          </Link>
        </div>
      )}

      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}

      {data && needHelp && (
        <div className="space-y-10">
          <Stats
            items={[
              {
                label: "Waiting for review",
                value: data.awaiting_review,
                href:
                  data.awaiting_review > 0 ? "/mentor/submissions" : undefined,
              },
              { label: "Active learners", value: data.learners },
              { label: "Exercises", value: data.exercises },
              {
                label: "Pass rate",
                value: data.pass_rate === null ? "–" : `${data.pass_rate}%`,
              },
            ]}
          />

          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[3fr_2fr]">
            <section>
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="text-xl font-bold">Latest submissions</h2>
                <Link href="/mentor/submissions" className="link text-sm">
                  View all
                </Link>
              </div>
              {submitted.length === 0 ? (
                <Empty
                  action={
                    data.exercises === 0 && (
                      <Link
                        href="/mentor/dashboard/create_exercise"
                        className="btn btn-primary"
                      >
                        Create an exercise
                      </Link>
                    )
                  }
                >
                  {data.exercises === 0
                    ? "Start with an exercise. Your learners' answers show up here."
                    : "No submissions yet. Your learners' answers show up here."}
                </Empty>
              ) : (
                <ul className="card divide-y divide-line">
                  {submitted.slice(0, 6).map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-4 p-4"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">
                          {s.user_name ?? "Unknown learner"}
                        </span>
                        <span className="block truncate text-sm text-muted">
                          {s.exercise_name}, {dateTime(s.submitted_at)}
                        </span>
                      </span>
                      <TestsBadge
                        passed={s.passed_tests}
                        total={s.total_tests}
                        done={s.is_completed}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-xl font-bold">Learners to check on</h2>
              {needHelp.length === 0 ? (
                <Empty>
                  {data.learners === 0
                    ? "No learners in your group yet. Accept them from Requests."
                    : "Everyone is on track."}
                </Empty>
              ) : (
                <ul className="card divide-y divide-line">
                  {needHelp.map((l) => (
                    <li key={l.learner_id} className="p-4">
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{l.name}</span>
                        <StatusBadge status={l.status} />
                      </span>
                      <span className="mt-1 block text-sm text-muted">
                        {l.note}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
