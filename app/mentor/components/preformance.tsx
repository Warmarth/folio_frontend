import Link from "next/link";
import { MentorPerformanceData } from "@/types/mentors/performance";
import { Empty, LevelBadge, Stats } from "@/app/components/ui";
import { daysAgo, plural, shortDate } from "@/lib/format";
import StatusBadge from "./StatusBadge";

export default function MentorPerformanceView({
  data,
}: {
  data: MentorPerformanceData;
}) {
  const maxDay = Math.max(...data.activity.map((d) => d.passed + d.failed), 1);
  const recent = data.activity.reduce((n, d) => n + d.passed + d.failed, 0);
  const needHelp = data.learner_rows.filter(
    (l) => l.status !== "on_track",
  ).length;

  return (
    <div className="space-y-10">
      <Stats
        items={[
          {
            label: "Active learners",
            value: data.learners,
            note:
              data.learners === 0
                ? "none yet"
                : needHelp > 0
                  ? `${needHelp} to check on`
                  : "all on track",
          },
          {
            label: "Pass rate",
            value: data.pass_rate === null ? "–" : `${data.pass_rate}%`,
            note: "of exercises tried",
          },
          {
            label: "Waiting for review",
            value: data.awaiting_review,
            href: data.awaiting_review > 0 ? "/mentor/submissions" : undefined,
          },
          { label: "XP awarded", value: data.xp_awarded },
        ]}
      />

      <section>
        <h2 className="mb-4 text-xl font-bold">Learners</h2>
        {data.learner_rows.length === 0 ? (
          <Empty>No active learners yet.</Empty>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="border-b border-line text-sm text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Learner</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Done</th>
                  <th className="px-5 py-3 text-right font-medium">Success</th>
                  <th className="px-5 py-3 text-right font-medium">XP</th>
                  <th className="px-5 py-3 font-medium">Last active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {data.learner_rows.map((l) => (
                  <tr key={l.learner_id}>
                    <td className="px-5 py-4">
                      <div className="font-semibold">{l.name}</div>
                      <div className="text-sm text-muted">{l.note}</div>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={l.status} />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {l.completed} of {data.exercises}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {l.success_rate === null ? "–" : `${l.success_rate}%`}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      {l.xp}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {daysAgo(l.last_active)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-xl font-bold">Exercises, hardest first</h2>
          {data.exercise_rows.length === 0 ? (
            <Empty
              action={
                <Link
                  href="/mentor/dashboard/create_exercise"
                  className="btn btn-primary"
                >
                  Create an exercise
                </Link>
              }
            >
              You haven&apos;t made any exercises yet.
            </Empty>
          ) : (
            <ul className="card divide-y divide-line">
              {data.exercise_rows.map((e) => (
                <li key={e.exercise_id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{e.title}</span>
                    <LevelBadge level={e.level} />
                  </div>
                  {e.learners_attempted === 0 ? (
                    <p className="mt-1 text-sm text-muted">
                      Nobody has tried this yet
                    </p>
                  ) : (
                    <>
                      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-fail/25">
                        <div
                          className="h-full bg-pass"
                          style={{ width: `${e.pass_rate ?? 0}%` }}
                        />
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        {e.learners_passed} of {e.learners_attempted} passed
                        {e.avg_attempts_to_pass !== null &&
                          `, ${plural(e.avg_attempts_to_pass, "attempt")} on average`}
                      </p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold">
            {plural(recent, "submission")} in the last 14 days
          </h2>
          <div className="card p-5">
            <div className="flex h-44 items-end gap-1.5">
              {data.activity.map((d) => {
                const total = d.passed + d.failed;
                return (
                  <div
                    key={d.date}
                    title={`${shortDate(d.date)}: ${d.passed} passed, ${d.failed} failed`}
                    className="flex h-full flex-1 flex-col justify-end gap-px"
                  >
                    {total === 0 ? (
                      <div className="h-1 rounded-sm bg-line" />
                    ) : (
                      <>
                        <div
                          className="bg-fail"
                          style={{ height: `${(100 * d.failed) / maxDay}%` }}
                        />
                        <div
                          className="bg-pass"
                          style={{ height: `${(100 * d.passed) / maxDay}%` }}
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted">
              <span>{shortDate(data.activity[0]?.date)}</span>
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 bg-pass" /> Passed
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 bg-fail" /> Failed
                </span>
              </span>
              <span>Today</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
