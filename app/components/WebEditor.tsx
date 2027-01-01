"use client";

import { useEffect, useId, useRef, useState } from "react";
import Editor, { loader, type OnMount } from "@monaco-editor/react";
import { Plus, X } from "lucide-react";
import {
  buildPreview,
  entryOf,
  type ConsoleLine,
  type WebFiles,
  type WebKind,
} from "@/lib/webPreview";
import {
  checkTypes,
  compilerOptions,
  hasTypes,
  type TypeMistake,
} from "@/lib/typeCheck";

const FILE_NAME: Record<WebKind, RegExp> = {
  page: /^[\w-]+\.(css|js)$/,
  react: /^[\w-]+\.(jsx|js|tsx|ts|css)$/,
};

const LANGUAGE: Record<string, string> = {
  html: "html",
  css: "css",
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
};

const LINE_COLOR = {
  log: "text-white/90",
  warn: "text-yellow-400",
  error: "text-red-400",
};

type Props = {
  kind: WebKind;
  /** The files to start from. Give the editor a new key to start again from others. */
  files: WebFiles;
  onChange?: (files: WebFiles) => void;
  readOnly?: boolean; // look and run, but not change
  left?: React.ReactNode; // what goes in the bar above the files
  right?: React.ReactNode;
  /** Filled with a check to do before handing the files in: false when their types are wrong. */
  checkRef?: React.RefObject<(() => Promise<boolean>) | null>;
  /** The height on wide screens, or "stacked" to put the page under the code in a narrow place. */
  layout?: "tall" | "short" | "stacked";
};

const SIDE_BY_SIDE = { code: "h-[65vh] xl:h-auto", page: "h-[75vh] xl:h-auto" };
const LAYOUT = {
  tall: { grid: "xl:h-[78vh] xl:grid-cols-2", ...SIDE_BY_SIDE },
  short: { grid: "xl:h-[32rem] xl:grid-cols-2", ...SIDE_BY_SIDE },
  stacked: { grid: "", code: "h-[24rem]", page: "h-[36rem]" },
};

/**
 * Files on one side, the running page on the other. Everything runs in the visitor's own browser.
 */
export default function WebEditor({
  kind,
  files: initialFiles,
  onChange,
  readOnly = false,
  left,
  right,
  checkRef,
  layout = "tall",
}: Props) {
  const [files, setFiles] = useState(initialFiles);
  const [active, setActive] = useState(() => entryOf(kind, initialFiles));
  const editorId = useId();
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState("");
  const [preview, setPreview] = useState<{ run: number; html: string } | null>(
    null,
  );
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const runRef = useRef<() => void>(() => {});
  const runs = useRef(0);
  const [busy, setBusy] = useState(false);
  const entry = entryOf(kind, files);
  const addressOf = (name: string) => `web-${editorId}/${name}`;

  function change(next: WebFiles) {
    setFiles(next);
    onChange?.(next);
  }

  /** Underlines mistakes in the files that were opened. With none, clears the last ones. */
  async function underline(mistakes: TypeMistake[]) {
    const monaco = await loader.init();
    for (const name of Object.keys(files)) {
      const model = monaco.editor.getModel(monaco.Uri.parse(addressOf(name)));
      if (!model) continue;
      monaco.editor.setModelMarkers(
        model,
        "folio-types",
        mistakes
          .filter(({ file }) => file === name)
          .map((mistake) => ({
            ...mistake,
            severity: monaco.MarkerSeverity.Error,
          })),
      );
    }
  }

  /** What is wrong with the types. Nothing may run, or be handed in, until they are right. */
  async function typeProblems(stopped: "Not run" | "Not submitted") {
    if (!hasTypes(files)) return [];
    try {
      const mistakes = await checkTypes(await loader.init(), files);
      await underline(mistakes);
      if (!mistakes.length) return [];
      return [
        `${stopped}: fix ${mistakes.length === 1 ? "this mistake" : `these ${mistakes.length} mistakes`} first.`,
        ...mistakes.map(
          ({ file, startLineNumber, message }) =>
            `${file}, line ${startLineNumber}: ${message}`,
        ),
      ];
    } catch {
      return [
        `${stopped}: the types could not be checked. Check your internet connection and try again.`,
      ];
    }
  }

  async function run() {
    if (busy) return;
    setBusy(true);
    setLines([]);
    try {
      const { html, problems } = await buildPreview(kind, files);
      const wrong = html === null ? [] : await typeProblems("Not run");
      setLines(
        [...wrong, ...problems].map((text) => ({ level: "error", text })),
      );
      if (html === null || wrong.length) setPreview(null);
      else setPreview({ run: ++runs.current, html });
    } finally {
      setBusy(false);
    }
  }

  async function check() {
    const wrong = await typeProblems("Not submitted");
    if (wrong.length) setLines(wrong.map((text) => ({ level: "error", text })));
    return wrong.length === 0;
  }

  useEffect(() => {
    runRef.current = run;
    if (checkRef) checkRef.current = check;
  });

  useEffect(() => {
    function receive({ source, data }: MessageEvent) {
      if (!data?.folioPreview || source !== frameRef.current?.contentWindow)
        return;
      const level: ConsoleLine["level"] =
        data.level in LINE_COLOR ? data.level : "log";
      setLines((all) =>
        [...all, { level, text: String(data.text) }].slice(-200),
      );
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  function addFile() {
    const name = newName.trim();
    if (!FILE_NAME[kind].test(name)) {
      setAddError(
        kind === "react"
          ? "Use a name like Card.jsx, Card.tsx or card.css"
          : "Use a name like menu.js or menu.css",
      );
      return;
    }
    if (Object.hasOwn(files, name)) {
      setAddError("There is already a file with that name");
      return;
    }
    change({ ...files, [name]: "" });
    setActive(name);
    setAdding(false);
    setNewName("");
    setAddError("");
  }

  function removeFile(name: string) {
    if (!window.confirm(`Delete ${name}?`)) return;
    const rest = Object.fromEntries(
      Object.entries(files).filter(([file]) => file !== name),
    );
    change(rest);
    setActive(entryOf(kind, rest));
  }

  const handleMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
      runRef.current(),
    );
    // While typing, show only slips such as a missing bracket. Types are checked on Run.
    const ts = monaco.languages.typescript;
    for (const defaults of [ts.javascriptDefaults, ts.typescriptDefaults]) {
      defaults.setCompilerOptions(compilerOptions(ts));
      defaults.setDiagnosticsOptions({
        noSemanticValidation: true,
        noSyntaxValidation: false,
        noSuggestionDiagnostics: true,
      });
      defaults.setModeConfiguration({
        ...defaults.modeConfiguration,
        diagnostics: true,
      });
    }
  };

  return (
    <div className={`grid gap-4 ${LAYOUT[layout].grid}`}>
      <section
        aria-label="Code"
        className={`flex min-w-0 flex-col overflow-hidden rounded-lg bg-[#1e1e1e] text-sm text-white ${LAYOUT[layout].code}`}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
          {left}
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={run}
              disabled={busy}
              title="Run (Ctrl+Enter)"
              className="min-h-9 rounded-md border border-white/30 px-5 font-semibold text-white hover:border-white"
            >
              {busy && hasTypes(files) ? "Checking..." : "Run"}
            </button>
            {right}
          </div>
        </div>

        <div className="flex flex-wrap items-center border-b border-white/10 px-2">
          {Object.keys(files).map((name) => (
            <span
              key={name}
              className={`flex items-center ${name === active ? "border-b-2 border-marker" : ""}`}
            >
              <button
                type="button"
                onClick={() => setActive(name)}
                aria-current={name === active ? "true" : undefined}
                className={`min-h-10 px-2 font-mono ${name === active ? "text-white" : "text-white/65 hover:text-white"}`}
              >
                {name}
              </button>
              {!readOnly && name === active && name !== entry && (
                <button
                  type="button"
                  onClick={() => removeFile(name)}
                  aria-label={`Delete ${name}`}
                  className="flex h-8 w-7 items-center justify-center text-white/65 hover:text-white"
                >
                  <X size={14} />
                </button>
              )}
            </span>
          ))}
          {readOnly ? null : adding ? (
            // Not a form: this editor can sit inside one.
            <div className="flex flex-wrap items-center gap-2 px-2 py-1">
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  addFile();
                }}
                aria-label="File name"
                autoFocus
                placeholder={
                  kind !== "react"
                    ? "menu.js"
                    : entry === "App.tsx"
                      ? "Card.tsx"
                      : "Card.jsx"
                }
                className="min-h-8 w-32 rounded border border-white/30 bg-transparent px-2 font-mono"
              />
              <button
                type="button"
                onClick={addFile}
                className="min-h-8 rounded px-2 hover:bg-white/10"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setAddError("");
                }}
                className="min-h-8 rounded px-2 text-white/70 hover:bg-white/10"
              >
                Cancel
              </button>
              {addError && (
                <span role="alert" className="text-yellow-400">
                  {addError}
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex min-h-10 items-center gap-1 px-2 text-white/65 hover:text-white"
            >
              <Plus size={15} /> New file
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1">
          <Editor
            height="100%"
            path={addressOf(active)}
            language={LANGUAGE[active.split(".").pop()!]}
            defaultValue={files[active]}
            onChange={(code) => change({ ...files, [active]: code ?? "" })}
            onMount={handleMount}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              automaticLayout: true,
              tabSize: 2,
              readOnly,
            }}
          />
        </div>
      </section>

      <div className={`flex min-w-0 flex-col gap-4 ${LAYOUT[layout].page}`}>
        <section
          aria-label="Preview"
          className="min-h-0 flex-1 overflow-hidden rounded-lg border border-line bg-white"
        >
          {preview ? (
            // Never add allow-same-origin: it would let this code read the learner's login.
            <iframe
              key={preview.run}
              ref={frameRef}
              title="Preview"
              srcDoc={preview.html}
              sandbox="allow-scripts allow-forms allow-modals"
              className="h-full w-full"
            />
          ) : (
            <p className="p-6 text-muted">
              {lines.length
                ? "Your page is not running. The console below says why."
                : "Press Run to see your page here."}
            </p>
          )}
        </section>
        <section
          aria-label="Console"
          className="flex h-40 shrink-0 flex-col rounded-lg bg-[#1e1e1e] text-sm"
        >
          <h2 className="px-3 pt-2 font-medium text-white/70">Console</h2>
          <div
            aria-live="polite"
            className="min-h-0 flex-1 space-y-1 overflow-auto p-3 font-mono"
          >
            {lines.length === 0 ? (
              <p className="text-white/60">
                Messages from console.log and errors appear here.
              </p>
            ) : (
              lines.map(({ level, text }, index) => (
                <pre
                  key={index}
                  className={`whitespace-pre-wrap break-words ${LINE_COLOR[level]}`}
                >
                  {text}
                </pre>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
