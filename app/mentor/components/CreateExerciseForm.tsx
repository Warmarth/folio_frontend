"use client";

import { FormEvent, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Loading, Notice, PageHeader } from "@/app/components/ui";
import { STARTERS, type WebFiles, type WebKind } from "@/lib/webPreview";
import { SQL_EXAMPLE, type SqlFields } from "@/lib/sql";
import { TestMode } from "@/types/learners/exerciseType";

const WebEditor = dynamic(() => import("@/app/components/WebEditor"), {
  ssr: false,
  loading: () => <Loading />,
});

const SqlExerciseFields = dynamic(() => import("./SqlExerciseFields"), {
  ssr: false,
  loading: () => <Loading />,
});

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

const MODES: { value: TestMode; label: string; detail: string }[] = [
  {
    value: "function",
    label: "Test a function",
    detail:
      "Folio calls it and checks what it returns. No input to read, nothing to print.",
  },
  {
    value: "program",
    label: "Test the whole program",
    detail: "Folio types in the input and checks what the program prints.",
  },
];

// What learners of a "frontend" exercise hand in.
const WEB_ANSWERS: { value: WebKind | ""; label: string; detail: string }[] = [
  { value: "page", label: "A web page", detail: "HTML, CSS and JavaScript" },
  { value: "react", label: "A React app", detail: "Components in JSX" },
  {
    value: "",
    label: "A written answer",
    detail: "Text only, nothing to build",
  },
];

// An example of a function test in each language: what a mentor and a learner would type.
const EXAMPLES: Record<string, { call: string; starter: string }> = {
  go: {
    call: "AddAll([]int{1, 2, 3})",
    starter: "package main\n\nfunc AddAll(numbers []int) int {\n\treturn 0\n}",
  },
  python: {
    call: "add_all([1, 2, 3])",
    starter: "def add_all(numbers):\n    pass",
  },
  javascript: {
    call: "addAll([1, 2, 3])",
    starter: "function addAll(numbers) {\n\n}",
  },
  typescript: {
    call: "addAll([1, 2, 3])",
    starter: "function addAll(numbers: number[]): number {\n  return 0;\n}",
  },
};

type TriedTest = {
  passed: boolean;
  actual_output?: string;
  printed?: string;
  stderr?: string;
  timed_out?: boolean;
};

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

export default function CreateExerciseForm({
  startCategory = "",
}: {
  startCategory?: string;
}) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(startCategory);
  const [difficulty, setDifficulty] = useState("easy");
  const [instructions, setInstructions] = useState("");
  const [evaluationCriteria, setEvaluationCriteria] = useState("");

  // Code exercises (category "programming")
  const [language, setLanguage] = useState("go");
  const [starterCode, setStarterCode] = useState("");
  const [testMode, setTestMode] = useState<TestMode>("function");
  const [testCases, setTestCases] = useState<TestCaseInput[]>([]);
  const [solution, setSolution] = useState("");

  // Web exercises (category "frontend")
  const [webAnswer, setWebAnswer] = useState<WebKind | "">("page");
  const [webFiles, setWebFiles] = useState<Record<WebKind, WebFiles>>(STARTERS);

  // SQL exercises (category "database")
  const [sqlAnswer, setSqlAnswer] = useState(true);
  const [sqlFields, setSqlFields] = useState<SqlFields>(SQL_EXAMPLE);
  const [trying, setTrying] = useState(false);
  const [tried, setTried] = useState<TriedTest[] | null>(null);
  const [tryError, setTryError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const isCodeExercise = category === "programming";
  const webKind = category === "frontend" && webAnswer ? webAnswer : null;
  const isSql = category === "database" && sqlAnswer;
  const callsFunction = testMode === "function";
  const example = EXAMPLES[language];
  // Rows left completely empty are ignored.
  const filledTests = testCases.filter(
    (t) => t.stdin.trim() || t.expected_output.trim(),
  );

  // Runs the tests on the mentor's own solution. Nothing is saved.
  async function tryTests() {
    setTrying(true);
    setTryError("");
    setTried(null);
    try {
      const response = await fetch(`${API_URL}/api/exercises/try_tests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
        body: JSON.stringify({
          language,
          test_mode: testMode,
          test_cases: filledTests,
          code: solution,
        }),
      });
      const data = await response.json();
      if (response.ok) setTried(data.data.results);
      else setTryError(data.message || "Could not try the tests.");
    } catch {
      setTryError("Could not connect to the server.");
    } finally {
      setTrying(false);
    }
  }

  function addTestCase() {
    setTried(null);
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
    setTried(null);
    setTestCases((prev) =>
      prev.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    );
  }

  function removeTestCase(index: number) {
    setTried(null);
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

    const cleanTests = isCodeExercise ? filledTests : [];
    if (cleanTests.some((t) => !t.expected_output.trim())) {
      setError(
        callsFunction
          ? "Every test needs the value it should return."
          : "Every test case needs an expected output.",
      );
      setLoading(false);
      return;
    }
    if (callsFunction && cleanTests.some((t) => !t.stdin.trim())) {
      setError("Every test needs a call to the function.");
      setLoading(false);
      return;
    }

    const suspicious =
      isCodeExercise &&
      (looksPasted(starterCode) ||
        (!callsFunction &&
          cleanTests.some(
            (t) => looksPasted(t.stdin) || looksPasted(t.expected_output),
          )));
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
            test_mode: testMode,
            test_cases: cleanTests,
          }),
          ...(webKind && {
            test_mode: webKind,
            starter_code: JSON.stringify(webFiles[webKind]),
          }),
          ...(isSql && { test_mode: "sql", ...sqlFields }),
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
    <div className={webKind || isSql ? "max-w-6xl" : "max-w-3xl"}>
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
              <option value="database">SQL and databases</option>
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
                Learners write and run code in the editor. Tests check it when
                they submit.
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
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setTried(null);
                  }}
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
                placeholder={
                  callsFunction
                    ? example.starter
                    : "What the editor starts with, e.g. the package line and function signature"
                }
                rows={8}
                spellCheck={false}
                className="input resize-y font-mono text-sm"
              />
              <PastedWarning text={starterCode} onFix={setStarterCode} />
            </div>

            <fieldset>
              <legend className="label">How should Folio test it?</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {MODES.map(({ value, label, detail }) => (
                  <label
                    key={value}
                    className="cursor-pointer rounded-md border border-line bg-surface p-4 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-brand"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="test-mode"
                        value={value}
                        checked={testMode === value}
                        onChange={() => {
                          setTestMode(value);
                          setTried(null);
                        }}
                        className="accent-brand"
                      />
                      {label}
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      {detail}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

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
                          {callsFunction
                            ? "Call the function"
                            : "Input, without quotes"}
                        </label>
                        <textarea
                          id={`field-8-${index}`}
                          value={test.stdin}
                          onChange={(e) =>
                            updateTestCase(index, { stdin: e.target.value })
                          }
                          rows={callsFunction ? 2 : 3}
                          placeholder={callsFunction ? example.call : undefined}
                          spellCheck={false}
                          className="input resize-y font-mono text-sm"
                        />
                        {!callsFunction && (
                          <PastedWarning
                            text={test.stdin}
                            onFix={(v) => updateTestCase(index, { stdin: v })}
                          />
                        )}
                      </div>

                      <div>
                        <label htmlFor={`field-9-${index}`} className="label">
                          {callsFunction
                            ? "It should return"
                            : "Expected output, without quotes"}
                        </label>
                        <textarea
                          id={`field-9-${index}`}
                          value={test.expected_output}
                          onChange={(e) =>
                            updateTestCase(index, {
                              expected_output: e.target.value,
                            })
                          }
                          rows={callsFunction ? 2 : 3}
                          placeholder={callsFunction ? "6" : undefined}
                          spellCheck={false}
                          className="input resize-y font-mono text-sm"
                        />
                        {!callsFunction && (
                          <PastedWarning
                            text={test.expected_output}
                            onFix={(v) =>
                              updateTestCase(index, { expected_output: v })
                            }
                          />
                        )}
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
                  only show pass or fail.{" "}
                  {callsFunction
                    ? "Write lists as [1, 2, 3], and yes or no as true or false."
                    : "Trailing spaces and the final newline are ignored when comparing output."}
                </p>
              )}
            </div>

            {filledTests.length > 0 && (
              <div>
                <label htmlFor="solution" className="label">
                  Try the tests on your own solution{" "}
                  <span className="font-normal text-muted">
                    (optional, never saved or shown)
                  </span>
                </label>
                <textarea
                  id="solution"
                  value={solution}
                  onChange={(e) => {
                    setSolution(e.target.value);
                    setTried(null);
                  }}
                  rows={8}
                  spellCheck={false}
                  className="input resize-y font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={tryTests}
                  disabled={trying || !solution.trim()}
                  className="btn btn-secondary mt-2"
                >
                  {trying ? "Trying..." : "Try the tests"}
                </button>
                <div aria-live="polite" className="mt-3 space-y-2">
                  {tryError && <Notice kind="error">{tryError}</Notice>}
                  {tried?.map((t, i) => (
                    <Notice key={i} kind={t.passed ? "success" : "error"}>
                      Test {i + 1}{" "}
                      {t.passed
                        ? "passes"
                        : `fails. ${callsFunction ? "It returned" : "It printed"}: ${t.actual_output || "nothing"}`}
                      {!t.passed && t.timed_out && " (time limit reached)"}
                      {!t.passed && t.stderr && (
                        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-xs">
                          {t.stderr}
                        </pre>
                      )}
                    </Notice>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* What learners build (frontend exercises only) */}
        {category === "frontend" && (
          <div className="space-y-6 rounded-md bg-paper p-5">
            <fieldset>
              <legend className="label">What will learners hand in?</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {WEB_ANSWERS.map(({ value, label, detail }) => (
                  <label
                    key={value}
                    className="cursor-pointer rounded-md border border-line bg-surface p-4 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-brand"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="web-answer"
                        value={value}
                        checked={webAnswer === value}
                        onChange={() => setWebAnswer(value)}
                        className="accent-brand"
                      />
                      {label}
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      {detail}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {webKind && (
              <div>
                <h2 className="text-lg font-bold">Starter files</h2>
                <p className="mb-3 mt-1 text-sm text-muted">
                  Learners begin with exactly these. Press Run to see the page
                  as they will.
                </p>
                <WebEditor
                  key={webKind}
                  kind={webKind}
                  files={webFiles[webKind]}
                  onChange={(files) =>
                    setWebFiles((all) => ({ ...all, [webKind]: files }))
                  }
                  layout="short"
                />
                <p className="hint">
                  There are no tests to write. The AI checks the learner&apos;s
                  files against your instructions, then you open their page and
                  review it.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tables and a query (database exercises only) */}
        {category === "database" && (
          <div className="space-y-6 rounded-md bg-paper p-5">
            <fieldset>
              <legend className="label">What will learners hand in?</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    sql: true,
                    label: "An SQL query",
                    detail: "Folio runs it on your tables and checks the rows",
                  },
                  {
                    sql: false,
                    label: "A written answer",
                    detail: "Text only, nothing to run",
                  },
                ].map(({ sql, label, detail }) => (
                  <label
                    key={label}
                    className="cursor-pointer rounded-md border border-line bg-surface p-4 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-brand"
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="sql-answer"
                        checked={sqlAnswer === sql}
                        onChange={() => setSqlAnswer(sql)}
                        className="accent-brand"
                      />
                      {label}
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      {detail}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {isSql && (
              <SqlExerciseFields value={sqlFields} onChange={setSqlFields} />
            )}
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
