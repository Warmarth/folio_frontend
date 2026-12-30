import Link from "next/link";
import { ProgressData } from "@/types/learners/progress";
import { cap, dateTime, plural, shortDate } from "@/lib/format";
import { Empty, ExerciseRow, Stats, TestsBadge } from "./ui";

export default function ProgressView({ data }: { data: ProgressData }) {
  const maxXp = Math.max(...data.xp_by_day.map((d) => d.xp), 1);
  const earnedRecently = data.xp_by_day.reduce((sum, d) => sum + d.xp, 0);
  const nothingYet = data.available === 0 && data.recent.length === 0;

  return (
    <div className="space-y-10">
      <Stats
        items={[
          { label: "Total XP", value: data.total_xp },
          {
            label: "Exercises done",
            value: data.completed,
            note: `of ${data.available}`,
          },
          {
            label: "Success rate",
            value: data.success_rate === null ? "–" : `${data.success_rate}%`,
            note: "passed, of those tried",
          },
          {
            label: "Streak",
            value: data.streak_days,
            note: data.streak_days === 1 ? "day" : "days in a row",
          },
        ]}
      />

      {nothingYet && (
        <Empty
          action={
            <Link href="/dashboard/mentorship" className="btn btn-primary">
              Find a mentor
            </Link>
          }
        >
          Nothing to track yet. Once you have a mentor and submit an exercise,
          your progress shows up here.
        </Empty>
      )}

      <div className="grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-xl font-bold">By level</h2>
          <div className="card space-y-4 p-5">
            {data.by_level.map((l) => (
              <div key={l.level}>
                <div className="flex justify-between gap-4">
                  <span className="font-medium">{cap(l.level)}</span>
                  <span className="text-sm text-muted">
                    {l.completed} of {l.total} done
                    {l.xp > 0 ? `, ${l.xp} XP` : ""}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{
                      width: `${l.total ? Math.round((100 * l.completed) / l.total) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold">
            {earnedRecently} XP in the last 14 days
          </h2>
          <div className="card p-5">
            <div className="flex h-40 items-end gap-1.5">
              {data.xp_by_day.map((d) => (
                <div
                  key={d.date}
                  title={`${shortDate(d.date)}: ${d.xp} XP`}
                  className={`flex-1 rounded-t-sm ${d.xp > 0 ? "bg-brand" : "bg-line"}`}
                  style={{
                    height: `${d.xp > 0 ? Math.max(Math.round((100 * d.xp) / maxXp), 8) : 2}%`,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 flex justify-between text-sm text-muted">
              <span>{shortDate(data.xp_by_day[0]?.date)}</span>
              <span>Today</span>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold">Keep going</h2>
          {data.in_progress.length === 0 ? (
            <Empty>Nothing half-finished. Pick a new exercise.</Empty>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {data.in_progress.map((e) => (
                <ExerciseRow
                  key={e.exercise_id}
                  href={`/dashboard/exercises/${e.exercise_id}`}
                  title={e.title}
                  level={e.level}
                  description={`Best so far: ${e.best_passed} of ${plural(e.total_tests, "test")} passed, ${plural(e.attempts, "attempt")}`}
                />
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold">Recent work</h2>
            <Link href="/dashboard/code-review" className="link text-sm">
              Open code review
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <Empty>No submissions yet.</Empty>
          ) : (
            <ul className="card divide-y divide-line">
              {data.recent.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {s.exercise_name}
                    </span>
                    <span className="text-sm text-muted">
                      {dateTime(s.submitted_at)}
                      {s.reviewed_at && ", reviewed"}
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
      </div>
    </div>
  );
}
