import { isWebKind, WEB_LABEL } from "./webPreview";

const LANGUAGE: Record<string, string> = {
  go: "Go",
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
};

/** What an exercise is done in, or nothing when the answer is written text. */
export function exerciseKind(exercise: {
  test_mode?: string;
  test_count?: number;
  language?: string;
}) {
  if (exercise.test_mode === "sql") return "SQL";
  if (isWebKind(exercise.test_mode)) return WEB_LABEL[exercise.test_mode];
  // Every exercise has a language, but only the ones with tests use it.
  return exercise.test_count ? LANGUAGE[exercise.language ?? ""] : undefined;
}
