"use client";

import { useEffect, useState } from "react";
import { mentorLearners } from "@/lib/api/serverRequests";
import { GroupLearner } from "@/types/mentors/menteeType";

function ago(iso: string | null) {
  if (!iso) return "No activity yet";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Active today";
  return days === 1 ? "Active yesterday" : `Active ${days} days ago`;
}

export default function MentorLearnersPage() {
  const [learners, setLearners] = useState<GroupLearner[]>([]);
  const [exercises, setExercises] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null); // the learner we are asking about
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    mentorLearners
      .getAll()
      .then((res) => {
        if (cancelled) return;
        setLearners(res.data);
        setExercises(res.exercises);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load your learners.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function remove(learner: GroupLearner) {
    setRemovingId(learner.learner_id);
    setError("");
    setNotice("");
    try {
      await mentorLearners.remove(learner.learner_id);
      setLearners((list) =>
        list.filter((l) => l.learner_id !== learner.learner_id),
      );
      setNotice(`${learner.name} was removed from your group.`);
      setConfirmId(null);
    } catch {
      setError(`Could not remove ${learner.name}. Please try again.`);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">Learners</h2>
        {!loading && !error && (
          <p className="text-sm text-slate-500">
            {learners.length} learner{learners.length === 1 ? "" : "s"} in your
            group, most XP first.
          </p>
        )}
      </div>

      {notice && (
        <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {loading && <p className="text-sm text-slate-500">Loading...</p>}

      {!loading && learners.length === 0 && !error && (
        <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No learners in your group yet. Learners who send you a mentorship
          request show up here once you accept.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {learners.map((l) => (
          <div
            key={l.learner_id}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-start gap-4">
              {l.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={l.image_url}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-500 text-lg font-semibold text-white">
                  {l.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-semibold">{l.name}</div>
                <div className="truncate text-sm text-slate-500">{l.email}</div>
              </div>
              <span className="shrink-0 rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                {l.xp} XP
              </span>
            </div>

            <div className="mt-4 space-y-1 text-sm text-slate-600">
              <div>
                {l.completed} of {exercises} exercise
                {exercises === 1 ? "" : "s"} done
                {l.attempted > l.completed &&
                  ` · ${l.attempted - l.completed} in progress`}
              </div>
              <div className="text-slate-400">{ago(l.last_active)}</div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              {confirmId === l.learner_id ? (
                <div className="space-y-2">
                  <p className="text-sm text-slate-600">
                    Remove {l.name} from your group? They lose access to your
                    exercises, and chat and calls with you close. Their code,
                    feedback and XP are kept.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => remove(l)}
                      disabled={removingId === l.learner_id}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                    >
                      {removingId === l.learner_id
                        ? "Removing..."
                        : "Yes, remove"}
                    </button>
                    <button
                      onClick={() => setConfirmId(null)}
                      disabled={removingId === l.learner_id}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setConfirmId(l.learner_id);
                    setNotice("");
                  }}
                  className="text-sm text-red-600 hover:underline"
                >
                  Remove from my group
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
