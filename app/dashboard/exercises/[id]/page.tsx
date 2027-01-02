"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import SubmitExercise from "@/app/components/submitExercise";
import PlaygroundEditor from "../../../components/playgroundeditor";
import { BackLink, Empty, LevelBadge, Loading } from "@/app/components/ui";
import { cap } from "@/lib/format";
import { testLabels } from "@/lib/testLabels";
import { isWebKind, WEB_LABEL } from "@/lib/webPreview";
import { ExerciseContent } from "@/types/learners/exerciseType";
import {
  exercise as exercises,
  submitExerciseFunction,
} from "@/lib/api/serverRequests";

const WebExercise = dynamic(() => import("@/app/components/WebExercise"), {
  ssr: false,
  loading: () => <Loading />,
});

const SqlExercise = dynamic(() => import("@/app/components/SqlExercise"), {
  ssr: false,
  loading: () => <Loading />,
});

export default function ExerciseDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [exercise, setExercise] = useState<ExerciseContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    async function loadExercise() {
      try {
        const data = await exercises.getExerciseById(id);
        const loaded = data.data ?? null;
        setExercise(loaded);

        // Already passed? The server keeps one passed submission per exercise.
        if (loaded) {
          try {
            setSolved((await submitExerciseFunction.getSubmitted(id)) !== null);
          } catch {
            setSolved(false); // could not ask; the exercise still opens
          }
        }
      } catch (error) {
        console.error("Exercise error:", error);
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      loadExercise();
    }
  }, [id]);

  const back = <BackLink href="/dashboard/exercises">All exercises</BackLink>;

  if (loading) return <Loading>Loading exercise...</Loading>;

  if (!exercise) {
    return (
      <>
        {back}
        <Empty>This exercise doesn&apos;t exist, or it was removed.</Empty>
      </>
    );
  }

  const examples = exercise.examples ?? [];
  const visibleExamples = examples.filter((e) => !e.is_hidden);
  const testCount = exercise.test_count ?? 0;
  const hiddenCount = Math.max(testCount - visibleExamples.length, 0);
  const labels = testLabels(exercise.test_mode);
  const webKind = isWebKind(exercise.test_mode) ? exercise.test_mode : null;
  const isSql = exercise.test_mode === "sql";
  const isCodeExercise =
    !webKind &&
    !isSql &&
    (exercise.category === "programming" || testCount > 0);

  const task = (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance">
          {exercise.title}
        </h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {exercise.level && <LevelBadge level={exercise.level} />}
          {isCodeExercise && exercise.language && (
            <span className="badge badge-plain">{cap(exercise.language)}</span>
          )}
          {isSql && <span className="badge badge-plain">SQL</span>}
          {webKind && (
            <span className="badge badge-plain">{WEB_LABEL[webKind]}</span>
          )}
          {exercise.xp_points !== undefined && (
            <span className="badge badge-plain">{exercise.xp_points} XP</span>
          )}
          {solved && <span className="badge badge-pass">Solved</span>}
        </div>
      </div>

      <p className="max-w-[70ch] text-lg leading-relaxed">
        {exercise.description}
      </p>

      {exercise.instructions && (
        <div>
          <h2 className="text-lg font-bold">Instructions</h2>
          <p className="mt-2 max-w-[70ch] whitespace-pre-wrap leading-relaxed">
            {exercise.instructions}
          </p>
        </div>
      )}

      {!isSql && visibleExamples.length > 0 && (
        <div>
          <h2 className="text-lg font-bold">Examples</h2>
          <div className="mt-3 space-y-3">
            {visibleExamples.map((example, index) => (
              <div key={example.id} className="card p-4">
                <h3 className="text-sm font-semibold">Example {index + 1}</h3>
                <dl className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {example.stdin ? (
                    <div className="min-w-0">
                      <dt className="text-sm text-muted">{labels.input}</dt>
                      <dd>
                        <pre className="mt-1 overflow-x-auto rounded bg-paper p-2 font-mono text-sm">
                          {example.stdin}
                        </pre>
                      </dd>
                    </div>
                  ) : null}
                  <div className="min-w-0">
                    <dt className="text-sm text-muted">{labels.expected}</dt>
                    <dd>
                      <pre className="mt-1 overflow-x-auto rounded bg-paper p-2 font-mono text-sm">
                        {example.expected_output}
                      </pre>
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isSql && testCount > 0 && (
        <p className="text-sm text-muted">
          Submitting checks your code against {testCount} test
          {testCount === 1 ? "" : "s"}
          {hiddenCount > 0 ? `, ${hiddenCount} of them hidden` : ""}.{" "}
          {exercise.test_mode === "function"
            ? "Write only the function: Folio calls it and checks what it returns, so there is no input to read and nothing to print."
            : "Use Run to try your code first."}
        </p>
      )}
    </section>
  );

  // SQL exercises get their tables and a query box, web exercises get files and a live page, code exercises the code editor, the rest a text box.
  return (
    <>
      {back}
      {isSql ? (
        <SqlExercise
          exerciseId={id}
          starterCode={exercise.starter_code}
          hasHiddenRows={hiddenCount > 0}
          solved={solved}
          onSolved={() => setSolved(true)}
        >
          {task}
        </SqlExercise>
      ) : webKind ? (
        <div className="space-y-8">
          {task}
          <WebExercise
            exerciseId={id}
            kind={webKind}
            starterCode={exercise.starter_code}
            solved={solved}
            onSolved={() => setSolved(true)}
          />
        </div>
      ) : isCodeExercise ? (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {task}
          <PlaygroundEditor
            language={exercise.language}
            starterCode={exercise.starter_code}
            exerciseId={id}
            examples={examples}
            testMode={exercise.test_mode}
            solved={solved}
            onSolved={() => setSolved(true)}
            className="h-[85vh] lg:sticky lg:top-6"
          />
        </div>
      ) : (
        <div className="max-w-3xl">
          {task}
          <SubmitExercise exerciseId={id} />
        </div>
      )}
    </>
  );
}
