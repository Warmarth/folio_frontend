import Link from "next/link";
import {
  LearnerStatus,
  MentorPerformanceData,
} from "@/types/mentors/performance";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const STATUS: Record<LearnerStatus, { label: string; style: string }> = {
  stuck: { label: "Stuck", style: "bg-red-600 text-white" },
  inactive: { label: "Inactive", style: "bg-amber-500 text-white" },
  not_started: { label: "Not started", style: "bg-slate-400 text-white" },
  on_track: { label: "On track", style: "bg-green-600 text-white" },
};

function ago(iso: string | null) {
  if (!iso) return "never";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : `${days} days ago`;
}

function Stat({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: string;
  note?: string;
  href?: string;
}) {
  const body = (
    <div className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400">
      <div className="text-xs uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-3xl font-bold">{value}</div>
      {note && <div className="mt-1 text-xs text-slate-400">{note}</div>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : <div>{body}</div>;
}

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
    <div className="space-y-8">
      <p className="text-sm text-slate-500">
        {data.graded} graded submission{data.graded === 1 ? "" : "s"} across{" "}
        {data.exercises} exercise
        {data.exercises === 1 ? "" : "s"}.
      </p>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Active learners"
          value={String(data.learners)}
          note={
            data.learners === 0
              ? "none yet"
              : needHelp > 0
                ? `${needHelp} need a look`
                : "all on track"
          }
        />
        <Stat
          label="Pass rate"
          value={data.pass_rate === null ? "-" : `${data.pass_rate}%`}
          note="learner-exercise pairs passed"
        />
        <Stat
          label="Awaiting review"
          value={String(data.awaiting_review)}
          note="passed, not reviewed yet"
          href="/mentor/submissions"
        />
        <Stat label="XP awarded" value={String(data.xp_awarded)} />
      </section>

      {/* Learners */}
      <section>
        <h2 className="mb-3 text-lg font-bold">Learners</h2>
        {data.learner_rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No active learners yet.{" "}
            <Link href="/mentor/learners" className="underline">
              Go to Learners
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Done</th>
                  <th className="px-4 py-3">Success</th>
                  <th className="px-4 py-3">XP</th>
                  <th className="px-4 py-3">Last active</th>
                </tr>
              </thead>
              <tbody>
                {data.learner_rows.map((l) => (
                  <tr
                    key={l.learner_id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">{l.name}</div>
                      <div className="text-xs text-slate-500">{l.note}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${STATUS[l.status].style}`}
                      >
                        {STATUS[l.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {l.completed} / {data.exercises}
                    </td>
                    <td className="px-4 py-3">
                      {l.success_rate === null ? "-" : `${l.success_rate}%`}
                    </td>
                    <td className="px-4 py-3">{l.xp}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {ago(l.last_active)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Exercises, hardest first */}
        <section>
          <h2 className="mb-3 text-lg font-bold">
            Exercises{" "}
            <span className="text-sm font-normal text-slate-500">
              · hardest first
            </span>
          </h2>
          {data.exercise_rows.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
              You haven't created any exercises yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.exercise_rows.map((e) => (
                <li
                  key={e.exercise_id}
                  className="rounded-lg border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{e.title}</span>
                    <span className="shrink-0 rounded-full border border-slate-300 px-2 py-0.5 text-xs">
                      {cap(e.level)}
                    </span>
                  </div>
                  {e.learners_attempted === 0 ? (
                    <div className="mt-1 text-xs text-slate-400">
                      Nobody has tried this yet
                    </div>
                  ) : (
                    <>
                      <div className="mt-2 h-2 rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-black"
                          style={{ width: `${e.pass_rate ?? 0}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-xs text-slate-500">
                        <span>
                          {e.learners_passed} of {e.learners_attempted} passed (
                          {e.pass_rate}%)
                        </span>
                        <span>
                          {e.avg_attempts_to_pass === null
                            ? ""
                            : `${e.avg_attempts_to_pass} attempt${e.avg_attempts_to_pass === 1 ? "" : "s"} to pass on average`}
                        </span>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Activity */}
        <section>
          <h2 className="mb-3 text-lg font-bold">
            Last 14 days{" "}
            <span className="text-sm font-normal text-slate-500">
              · {recent} submission{recent === 1 ? "" : "s"}
            </span>
          </h2>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex h-36 items-end gap-1">
              {data.activity.map((d) => {
                const total = d.passed + d.failed;
                return (
                  <div
                    key={d.date}
                    title={`${d.date}: ${d.passed} passed, ${d.failed} failed`}
                    className="flex flex-1 flex-col justify-end"
                    style={{ height: "100%" }}
                  >
                    {total === 0 ? (
                      <div className="h-1 rounded-sm bg-slate-100" />
                    ) : (
                      <>
                        <div
                          className="bg-red-500"
                          style={{ height: `${(100 * d.failed) / maxDay}%` }}
                        />
                        <div
                          className="bg-green-600"
                          style={{ height: `${(100 * d.passed) / maxDay}%` }}
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
              <span>{data.activity[0]?.date}</span>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 bg-green-600" /> passed
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2 w-2 bg-red-500" /> failed
                </span>
              </span>
              <span>today</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
