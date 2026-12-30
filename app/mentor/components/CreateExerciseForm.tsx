"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Notice, PageHeader } from "@/app/components/ui";

type TestCaseInput = {
  stdin: string;
  expected_output: string;
  is_hidden: boolean;
};

const LANGUAGES = [
  { value: "go", label: "Go" },
  { value: "python", label: "Python" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
];

const MAX_TEST_CASES = 10; // same limit as the backend

// Text copied from JSON has line breaks typed as \n and values wrapped in quotes.
// Fix both: real line breaks, and no wrapping quotes.
function fixPasted(text: string) {
  let t = text;
  if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) t = t.slice(1, -1);
  if (!t.includes("\n") && t.includes("\\n"))
    t = t.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
  return t;
}
const looksPasted = (text: string) => fixPasted(text) !== text;

function PastedWarning({
  text,
  onFix,
}: {
  text: string;
  onFix: (fixed: string) => void;
}) {
  if (!looksPasted(text)) return null;
  return (
    <p className="mt-1.5 text-sm text-warn">
      This looks copied from JSON: it has quote marks or \n typed as text.
      Learners would see it exactly like this.{" "}
      <button
        type="button"
        onClick={() => onFix(fixPasted(text))}
        className="font-medium underline"
      >
        Fix it
      </button>
    </p>
  );
}

export default function CreateExerciseForm() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("easy");
  const [instructions, setInstructions] = useState("");
  const [evaluationCriteria, setEvaluationCriteria] = useState("");

  // Code exercises (category "programming")
  const [language, setLanguage] = useState("go");
  const [starterCode, setStarterCode] = useState("");
  const [testCases, setTestCases] = useState<TestCaseInput[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const isCodeExercise = category === "programming";

  function addTestCase() {
    // The first test is a visible example; later ones default to hidden.
    setTestCases((prev) =>
      prev.length >= MAX_TEST_CASES
        ? prev
        : [
            ...prev,
            { stdin: "", expected_output: "", is_hidden: prev.length > 0 },
          ],
    );
  }

  function updateTestCase(index: number, patch: Partial<TestCaseInput>) {
    setTestCases((prev) =>
      prev.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    );
  }

  function removeTestCase(index: number) {
    setTestCases((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    const token = localStorage.getItem("access_token");

    if (!token) {
      setError("You must be logged in as a mentor.");
      setLoading(false);
      return;
    }

    // Ignore rows left completely empty; every other row needs an expected output.
    const cleanTests = isCodeExercise
      ? testCases.filter((t) => t.stdin.trim() || t.expected_output.trim())
      : [];
    if (cleanTests.some((t) => !t.expected_output.trim())) {
      setError("Every test case needs an expected output.");
      setLoading(false);
      return;
    }

    const suspicious =
      isCodeExercise &&
      (looksPasted(starterCode) ||
        cleanTests.some(
          (t) => looksPasted(t.stdin) || looksPasted(t.expected_output),
        ));
    if (
      suspicious &&
      !window.confirm(
        "Some fields look copied from JSON (quote marks or \\n as text). Save anyway?",
      )
    ) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/exercises/create_exercise`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          instructions: instructions.trim(),
          evaluation_criteria: evaluationCriteria.trim(),
          level: difficulty,
          ...(isCodeExercise && {
            language,
            starter_code: starterCode,
            test_cases: cleanTests,
          }),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to create exercise.");
        return;
      }

      setSuccess(data.message || "Exercise created successfully.");

      setTimeout(() => {
        router.push("/mentor/exercises");
      }, 1000);
    } catch (error) {
      console.error(error);
      setError("Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title="New exercise">
        Learners in your group can start it as soon as you save.
      </PageHeader>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card space-y-6 p-6 sm:p-8">
        {/* Title */}
        <div>
          <label htmlFor="field-1" className="label">
            Title
          </label>

          <input
            id="field-1"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Build a REST API"
            required
            className="input"
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="field-2" className="label">
            Description
          </label>

          <textarea
            id="field-2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Briefly explain what this exercise is about..."
            rows={4}
            required
            className="input resize-y"
          />
        </div>

        {/* Category + Difficulty */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="field-3" className="label">
              Category
            </label>

            <select
              id="field-3"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="input"
            >
              <option value="">Select category</option>
              <option value="programming">Programming</option>
              <option value="frontend">Frontend</option>
              <option value="backend">Backend</option>
              <option value="database">Database</option>
              <option value="design">Design</option>
              <option value="business">Business</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="field-4" className="label">
              Difficulty
            </label>

            <select
              id="field-4"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="input"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="expert">Expert</option>
              <option value="possible">Possible</option>
            </select>
          </div>
        </div>

        {/* Instructions */}
        <div>
          <label htmlFor="field-5" className="label">
            Instructions
          </label>

          <textarea
            id="field-5"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Tell the learner exactly what they need to do..."
            rows={7}
            required
            className="input resize-y"
          />
        </div>

        {/* Code playground (programming exercises only) */}
        {isCodeExercise && (
          <div className="space-y-6 rounded-md bg-paper p-5">
            <div>
              <h2 className="text-lg font-bold">Code and tests</h2>
              <p className="mt-1 text-sm text-muted">
                Learners write and run code in the editor. Tests check their
                output when they submit.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="field-6" className="label">
                  Language
                </label>

                <select
                  id="field-6"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="input"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="field-7" className="label">
                Starter code{" "}
                <span className="font-normal text-muted">(optional)</span>
              </label>

              <textarea
                id="field-7"
                value={starterCode}
                onChange={(e) => setStarterCode(e.target.value)}
                placeholder="What the editor starts with, e.g. the package line and function signature"
                rows={8}
                spellCheck={false}
                className="input resize-y font-mono text-sm"
              />
              <PastedWarning text={starterCode} onFix={setStarterCode} />
            </div>

            {/* Test cases */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-sm font-medium">
                  Test cases{" "}
                  <span className="font-normal text-muted">
                    ({testCases.length}/{MAX_TEST_CASES})
                  </span>
                </label>

                <button
                  type="button"
                  onClick={addTestCase}
                  disabled={testCases.length >= MAX_TEST_CASES}
                  className="btn btn-secondary"
                >
                  Add test case
                </button>
              </div>

              {testCases.length === 0 && (
                <p className="rounded-md border border-dashed border-muted/50 px-4 py-6 text-center text-muted">
                  No tests yet. Learners can run their code, but they can&apos;t
                  submit until you add tests.
                </p>
              )}

              <div className="space-y-3">
                {testCases.map((test, index) => (
                  <div key={index} className="card p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-semibold">Test {index + 1}</span>

                      <button
                        type="button"
                        onClick={() => removeTestCase(index)}
                        className="btn btn-quiet"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <label htmlFor={`field-8-${index}`} className="label">
                          Input, without quotes
                        </label>
                        <textarea
                          id={`field-8-${index}`}
                          value={test.stdin}
                          onChange={(e) =>
                            updateTestCase(index, { stdin: e.target.value })
                          }
                          rows={3}
                          spellCheck={false}
                          className="input resize-y font-mono text-sm"
                        />
                        <PastedWarning
                          text={test.stdin}
                          onFix={(v) => updateTestCase(index, { stdin: v })}
                        />
                      </div>

                      <div>
                        <label htmlFor={`field-9-${index}`} className="label">
                          Expected output, without quotes
                        </label>
                        <textarea
                          id={`field-9-${index}`}
                          value={test.expected_output}
                          onChange={(e) =>
                            updateTestCase(index, {
                              expected_output: e.target.value,
                            })
                          }
                          rows={3}
                          spellCheck={false}
                          className="input resize-y font-mono text-sm"
                        />
                        <PastedWarning
                          text={test.expected_output}
                          onFix={(v) =>
                            updateTestCase(index, { expected_output: v })
                          }
                        />
                      </div>
                    </div>

                    <label className="mt-3 flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-brand"
                        checked={test.is_hidden}
                        onChange={(e) =>
                          updateTestCase(index, { is_hidden: e.target.checked })
                        }
                      />
                      Hidden from learners
                    </label>
                  </div>
                ))}
              </div>

              {testCases.length > 0 && (
                <p className="hint">
                  Visible tests are shown to learners as examples. Hidden tests
                  only show pass or fail. Trailing spaces and the final newline
                  are ignored when comparing output.
                </p>
              )}
            </div>
          </div>
        )}

        {/* What the AI should check for */}
        <div>
          <label htmlFor="field-10" className="label">
            What the AI should check for
          </label>

          <textarea
            id="field-10"
            value={evaluationCriteria}
            onChange={(e) => setEvaluationCriteria(e.target.value)}
            placeholder="What should the AI look for when evaluating the learner's answer?"
            rows={5}
            className="input resize-y"
          />

          <p className="hint">
            Only mentors see these criteria. Folio&apos;s AI evaluator can use
            them when scoring submissions.
          </p>
        </div>

        {/* Messages */}
        {error && <Notice kind="error">{error}</Notice>}

        {success && <Notice kind="success">{success}</Notice>}

        {/* Actions */}
        <div className="flex justify-end gap-3 border-t border-line pt-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="btn btn-secondary"
          >
            Cancel
          </button>

          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Saving..." : "Save exercise"}
          </button>
        </div>
      </form>
    </div>
  );
}
