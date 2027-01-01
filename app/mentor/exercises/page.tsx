"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { menteeExerciseData } from "@/types/mentors/menteeExercise";
import { exerciseKind } from "@/lib/exerciseKind";
import { mentorExercise } from "@/lib/api/serverRequests";
import {
  Empty,
  ExerciseRow,
  Loading,
  Notice,
  PageHeader,
} from "@/app/components/ui";

const ExercisesPage = () => {
  const [exercises, setExercises] = useState<menteeExerciseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchExercises = async () => {
      try {
        const data = await mentorExercise.getExercise();
        setExercises(data.data || []);
      } catch (error) {
        console.error("Error fetching exercises:", error);
        setError("Could not load your exercises. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchExercises();
  }, []);

  return (
    <>
      <PageHeader
        title="Your exercises"
        actions={
          <Link
            href="/mentor/dashboard/create_exercise?kind=sql"
            className="btn btn-secondary"
          >
            New SQL exercise
          </Link>
        }
      >
        Every learner in your group can work on these.
      </PageHeader>

      {loading && <Loading>Loading exercises...</Loading>}
      {error && <Notice kind="error">{error}</Notice>}
      {!loading && !error && exercises.length === 0 && (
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
      )}

      <div className="grid grid-cols-1 gap-3">
        {exercises.map((exercise) => (
          <ExerciseRow
            key={exercise.id}
            href={`/mentor/exercises/${exercise.id}`}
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
};

export default ExercisesPage;
