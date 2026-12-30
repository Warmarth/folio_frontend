"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Profile } from "@/types/learners/users";
import { ProgressData } from "@/types/learners/progress";
import { progress, users } from "@/lib/api/serverRequests";
import {
  Avatar,
  Empty,
  ExerciseRow,
  Loading,
  Notice,
  PageHeader,
  Stats,
} from "@/app/components/ui";
import { plural } from "@/lib/format";

export default function DashboardPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    progress
      .getMine()
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load your progress. Please refresh the page.");
      });
    users
      .getUsers()
      .then((res) => {
        if (!cancelled) setProfiles(res.data);
      })
      .catch((err) => console.error("Profiles error:", err));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="Home"
        actions={
          <Link href="/dashboard/exercises" className="btn btn-primary">
            See exercises
          </Link>
        }
      >
        Pick up where you stopped, or start something new.
      </PageHeader>

      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}

      {data && (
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
                value:
                  data.success_rate === null ? "–" : `${data.success_rate}%`,
              },
              {
                label: "Streak",
                value: data.streak_days,
                note: data.streak_days === 1 ? "day" : "days in a row",
              },
            ]}
          />

          <section>
            <h2 className="mb-4 text-xl font-bold">Keep going</h2>
            {data.available === 0 ? (
              <Empty
                action={
                  <Link
                    href="/dashboard/mentorship"
                    className="btn btn-primary"
                  >
                    Find a mentor
                  </Link>
                }
              >
                Exercises come from your mentor. Choose one, and their exercises
                show up here once they accept you.
              </Empty>
            ) : data.in_progress.length === 0 ? (
              <Empty
                action={
                  <Link href="/dashboard/exercises" className="btn btn-primary">
                    Choose an exercise
                  </Link>
                }
              >
                Nothing half-finished. Start your next exercise.
              </Empty>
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
        </div>
      )}

      {profiles.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">Other learners</h2>
          <ul className="card divide-y divide-line">
            {profiles.map((profile) => (
              <li key={profile.id}>
                <Link
                  href={`/dashboard/user/${profile.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-paper"
                >
                  <Avatar name={profile.name} src={profile.image_url} />
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {profile.name || "Unnamed"}
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {profile.bio || "No bio yet"}
                    </span>
                  </span>
                  <span className="badge badge-plain ml-auto">
                    {profile.total_xp ?? 0} XP
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
