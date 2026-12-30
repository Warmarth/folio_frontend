"use client";

import { useEffect, useState } from "react";
import { mentorLearners } from "@/lib/api/serverRequests";
import { GroupLearner } from "@/types/mentors/menteeType";
import {
  Avatar,
  Empty,
  Loading,
  Notice,
  PageHeader,
} from "@/app/components/ui";
import { daysAgo, plural } from "@/lib/format";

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
    <>
      <PageHeader title="Learners">
        {loading
          ? undefined
          : `${plural(learners.length, "learner")} in your group, most XP first.`}
      </PageHeader>

      <div className="space-y-4">
        {notice && <Notice kind="success">{notice}</Notice>}
        {error && <Notice kind="error">{error}</Notice>}
        {loading && <Loading />}

        {!loading && learners.length === 0 && !error && (
          <Empty>
            No learners in your group yet. When a learner asks for your help,
            accept them from Requests at the top of the page.
          </Empty>
        )}

        {learners.length > 0 && (
          <ul className="card divide-y divide-line">
            {learners.map((l) => (
              <li key={l.learner_id} className="p-5">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Avatar
                    name={l.name}
                    src={l.image_url}
                    className="h-12 w-12 text-lg"
                  />
                  <div className="min-w-0 flex-1 basis-48">
                    <h2 className="text-lg font-semibold">{l.name}</h2>
                    <p className="truncate text-sm text-muted">{l.email}</p>
                  </div>
                  <div className="basis-44">
                    <p className="font-medium">
                      {l.completed} of {exercises} done
                    </p>
                    <p className="text-sm text-muted">
                      {l.attempted > l.completed &&
                        `${l.attempted - l.completed} in progress, `}
                      {l.last_active
                        ? `active ${daysAgo(l.last_active)}`
                        : "not active yet"}
                    </p>
                  </div>
                  <span className="badge badge-plain">{l.xp} XP</span>
                  <button
                    type="button"
                    aria-label={`Remove ${l.name}`}
                    onClick={() => {
                      setConfirmId(l.learner_id);
                      setNotice("");
                    }}
                    className="btn btn-quiet"
                  >
                    Remove
                  </button>
                </div>

                {confirmId === l.learner_id && (
                  <div className="mt-4 rounded-md bg-fail-soft p-4">
                    <p className="max-w-[70ch]">
                      Remove {l.name} from your group? They lose access to your
                      exercises, and chat and calls with you close. Their code,
                      feedback and XP are kept.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => remove(l)}
                        disabled={removingId === l.learner_id}
                        className="btn btn-danger"
                      >
                        {removingId === l.learner_id
                          ? "Removing..."
                          : "Remove learner"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        disabled={removingId === l.learner_id}
                        className="btn btn-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
