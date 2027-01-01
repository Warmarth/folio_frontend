"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExerciseData } from "@/types/learners/exerciseType";
import { exerciseKind } from "@/lib/exerciseKind";
import { exercise } from "@/lib/api/serverRequests";
import {
  Empty,
  ExerciseRow,
  Loading,
  Notice,
  PageHeader,
} from "@/app/components/ui";

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<ExerciseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadExercises() {
      try {
        const data = await exercise.getExercise();
        setExercises(data.data);
      } catch (error) {
        console.error("Exercises error:", error);
        setError("Could not load exercises. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    }

    loadExercises();
  }, []);

  return (
    <>
      <PageHeader title="Exercises">
        Solve one, submit it, and get feedback on your work.
      </PageHeader>

      {loading && <Loading>Loading exercises...</Loading>}
      {error && <Notice kind="error">{error}</Notice>}
      {!loading && !error && exercises.length === 0 && (
        <Empty
          action={
            <Link href="/dashboard/mentorship" className="btn btn-primary">
              Find a mentor
            </Link>
          }
        >
          No exercises yet. They come from your mentor, and show up here once a
          mentor accepts you.
        </Empty>
      )}

      <div className="grid grid-cols-1 gap-3">
        {exercises.map((exercise) => (
          <ExerciseRow
            key={exercise.id}
            href={`/dashboard/exercises/${exercise.id}`}
            title={exercise.title}
            description={exercise.description}
            level={exercise.level}
            xp={exercise.xp_points}
            kind={exerciseKind(exercise)}
          />
        ))}
      </div>
    </>
  );
}
