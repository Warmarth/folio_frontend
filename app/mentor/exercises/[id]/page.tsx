"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Exercise } from "@/types/mentors/menteeExercise";
import { BackLink, Empty, LevelBadge, Loading } from "@/app/components/ui";
import { cap, shortDate } from "@/lib/format";
import { mentorExercise } from "@/lib/api/serverRequests";

export default function ExerciseDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadExercise() {
      try {
        const data = await mentorExercise.getExerciseById(id);
        setExercise(data.data || null);
      } catch (error) {
        console.error("Error fetching exercise:", error);
      } finally {
        setLoading(false);
      }
    }

    loadExercise();
  }, [id]);

  if (loading) return <Loading>Loading exercise...</Loading>;

  return (
    <>
      <BackLink href="/mentor/exercises">Your exercises</BackLink>
      {exercise ? (
        <article className="card max-w-3xl p-6 sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight">
            {exercise.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
            {exercise.level && <LevelBadge level={exercise.level} />}
            {exercise.category && (
              <span className="badge badge-plain">
                {cap(exercise.category)}
              </span>
            )}
            <span className="badge badge-plain">
              {exercise.xp_points ?? 0} XP
            </span>
            {exercise.created_at && (
              <span>Created {shortDate(exercise.created_at)}</span>
            )}
          </div>

          <p className="mt-6 text-lg leading-relaxed">{exercise.description}</p>

          {[
            { title: "Instructions", text: exercise.instructions },
            {
              title: "What the AI checks for",
              text: exercise.evaluation_criteria,
            },
          ].map(
            ({ title, text }) =>
              text && (
                <section key={title} className="mt-8">
                  <h2 className="text-lg font-bold">{title}</h2>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed">
                    {text}
                  </p>
                </section>
              ),
          )}
        </article>
      ) : (
        <Empty>This exercise doesn&apos;t exist, or it was removed.</Empty>
      )}
    </>
  );
}
