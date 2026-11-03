import Link from "next/link";
import { ProgressData } from "@/types/learners/progress";

function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="rounded-lg border border-black/10 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-black/50">
        {label}
      </div>
      <div className="mt-1 text-3xl font-serif">{value}</div>
      {note && <div className="mt-1 text-xs text-black/40">{note}</div>}
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ProgressView({ data }: { data: ProgressData }) {
  const maxXp = Math.max(...data.xp_by_day.map((d) => d.xp), 1);
  const earnedRecently = data.xp_by_day.reduce((sum, d) => sum + d.xp, 0);
  const nothingYet = data.available === 0 && data.recent.length === 0;

  return (
    <div className="space-y-8">
      {/* The four numbers */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total XP" value={String(data.total_xp)} />
        <Stat
          label="Completed"
          value={`${data.completed}`}
          note={`of ${data.available} exercises`}
        />
        <Stat
          label="Success rate"
          value={data.success_rate === null ? "-" : `${data.success_rate}%`}
          note="exercises passed out of those tried"
        />
        <Stat
          label="Streak"
          value={`${data.streak_days}`}
          note={data.streak_days === 1 ? "day in a row" : "days in a row"}
        />
      </section>

      {nothingYet && (
        <div className="rounded-lg border border-dashed border-black/20 p-8 text-center text-sm text-black/60">
          Nothing to track yet. Once you have a mentor and submit an exercise,
          your progress shows up here.
          <div className="mt-3">
            <Link
              href="/dashboard/exercises"
              className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
            >
              See exercises
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* By level */}
        <section>
          <h2 className="mb-3 text-lg font-serif">By level</h2>
          <div className="space-y-3 rounded-lg border border-black/10 bg-white p-4">
            {data.by_level.map((l) => (
              <div key={l.level}>
                <div className="flex justify-between text-sm">
                  <span>{cap(l.level)}</span>
                  <span className="text-black/50">
                    {l.completed}/{l.total} done
                    {l.xp > 0 ? ` · ${l.xp} XP` : ""}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-black/10">
                  <div
                    className="h-2 rounded-full bg-black"
                    style={{
                      width: `${l.total ? Math.round((100 * l.completed) / l.total) : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* XP over the last 14 days */}
        <section>
          <h2 className="mb-3 text-lg font-serif">
            Last 14 days{" "}
            <span className="text-sm font-sans text-black/50">
              · {earnedRecently} XP
            </span>
          </h2>
          <div className="rounded-lg border border-black/10 bg-white p-4">
            <div className="flex h-28 items-end gap-1">
              {data.xp_by_day.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.xp} XP`}
                  className={`flex-1 rounded-sm ${d.xp > 0 ? "bg-black" : "bg-black/10"}`}
                  style={{
                    height: `${d.xp > 0 ? Math.max(Math.round((100 * d.xp) / maxXp), 8) : 4}%`,
                  }}
                />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-black/40">
              <span>{data.xp_by_day[0]?.date}</span>
              <span>today</span>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Keep going */}
        <section>
          <h2 className="mb-3 text-lg font-serif">Keep going</h2>
          {data.in_progress.length === 0 ? (
            <p className="rounded-lg border border-dashed border-black/20 p-4 text-sm text-black/50">
              Nothing half-finished. Pick a new exercise.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.in_progress.map((e) => (
                <li key={e.exercise_id}>
                  <Link
                    href={`/dashboard/exercises/${e.exercise_id}`}
                    className="block rounded-lg border border-black/10 bg-white p-3 hover:border-black/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{e.title}</span>
                      <span className="shrink-0 rounded-full border border-black/20 px-2 py-0.5 text-xs">
                        {cap(e.level)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-black/50">
                      Best: {e.best_passed}/{e.total_tests} tests · {e.attempts}{" "}
                      attempt{e.attempts === 1 ? "" : "s"}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent activity */}
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-serif">Recent activity</h2>
            <Link
              href="/dashboard/code-review"
              className="text-sm text-black/50 hover:text-black"
            >
              Open code review →
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="rounded-lg border border-dashed border-black/20 p-4 text-sm text-black/50">
              No submissions yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.recent.map((s) => (
                <li
                  key={s.id}
                  className="rounded-lg border border-black/10 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      <span
                        className={
                          s.is_completed ? "text-green-700" : "text-red-700"
                        }
                      >
                        {s.is_completed ? "✓" : "✗"}
                      </span>{" "}
                      <span className="font-medium">{s.exercise_name}</span>
                    </span>
                    <span className="shrink-0 text-xs text-black/60">
                      {s.total_tests > 0
                        ? `${s.passed_tests}/${s.total_tests} tests`
                        : ""}
                      {s.is_completed && s.score ? ` · +${s.score} XP` : ""}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-black/40">
                    <span>
                      {s.submitted_at
                        ? new Date(s.submitted_at).toLocaleString()
                        : ""}
                    </span>
                    {s.reviewed_at && <span>Mentor reviewed</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
