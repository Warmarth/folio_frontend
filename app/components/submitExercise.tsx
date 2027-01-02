"use client";

import { useCallback, useEffect, useState } from "react";
import {
  SubmissionType,
  SubmitExerciseProps,
} from "@/types/learners/submitExercise";
import { RequestError, submitExerciseFunction } from "@/lib/api/serverRequests";
import { Loading, Notice } from "./ui";

interface DataProp {
  message?: string;
  submission?: SubmissionType;
}

export default function SubmitExercise({ exerciseId }: SubmitExerciseProps) {
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSubmission, setCheckingSubmission] = useState(true);
  const [submission, setSubmission] = useState<SubmissionType | null>(null);
  const [error, setError] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!answer.trim()) {
      setError("Please enter an answer.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = (await submitExerciseFunction.postExercise(exerciseId, {
        answer: answer.trim(),
      })) as DataProp;

      setSubmission(data.submission ?? {});
      setHasSubmitted(true);
      setAnswer("");
    } catch (error) {
      // The API says why it refused. Anything else means it could not be reached.
      if (!(error instanceof RequestError)) {
        setError("Could not reach the server. Try again in a minute.");
      } else if (error.status === 401 || error.status === 422) {
        setError(
          "Your session has expired. Copy your answer, then sign in again.",
        );
      } else {
        setError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }

  const getExercise = useCallback(async () => {
    try {
      setCheckingSubmission(true);
      setError("");

      const submitted = await submitExerciseFunction.getSubmitted(exerciseId);

      setSubmission(submitted);
      setHasSubmitted(Boolean(submitted));
    } catch (error) {
      console.error("Get submitted exercise error:", error);
      // setError("Something went wrong while retrieving your submission.");
    } finally {
      setCheckingSubmission(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void getExercise();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [getExercise]);

  if (checkingSubmission) return <Loading>Checking your submission...</Loading>;

  return (
    <section className="card mt-8 p-6">
      <h2 className="text-xl font-bold">
        {hasSubmitted ? "Your submission" : "Your answer"}
      </h2>

      {!hasSubmitted && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <textarea
            aria-label="Your answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Explain it in your own words..."
            rows={8}
            disabled={loading}
            className="input resize-y"
          />
          {error && <Notice kind="error">{error}</Notice>}
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Submitting..." : "Submit answer"}
          </button>
        </form>
      )}

      {submission && (
        <div className="mt-4 space-y-5">
          <p className="flex flex-wrap gap-2">
            <span
              className={`badge ${submission.is_completed ? "badge-pass" : "badge-fail"}`}
            >
              {submission.is_completed ? "Passed" : "Not passed"}
            </span>
            <span className="badge badge-plain">
              {submission.score ?? 0} XP
            </span>
          </p>

          {submission.feedback && (
            <div className="rounded-md bg-marker/40 p-4">
              <h3 className="text-sm font-semibold">Feedback</h3>
              <p className="mt-1 max-w-[70ch] leading-relaxed">
                {submission.feedback}
              </p>
            </div>
          )}

          {submission.answer && (
            <div>
              <h3 className="text-sm font-semibold">What you wrote</h3>
              <p className="mt-1 max-w-[70ch] whitespace-pre-wrap leading-relaxed">
                {submission.answer}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
