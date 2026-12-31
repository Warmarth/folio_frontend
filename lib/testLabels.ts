import { TestMode } from "@/types/learners/exerciseType";

/** What the two halves of a test are called, for each kind of test. */
export const testLabels = (mode?: TestMode) =>
  mode === "function"
    ? { input: "Call", expected: "Should return", actual: "Returned" }
    : { input: "Input", expected: "Expected output", actual: "Got" };
