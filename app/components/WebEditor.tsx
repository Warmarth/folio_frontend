"use client";

import { useEffect, useId, useRef, useState } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { Plus, X } from "lucide-react";
import {
  buildPreview,
  ENTRY,
  type ConsoleLine,
  type WebFiles,
  type WebKind,
} from "@/lib/webPreview";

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
  layout = "tall",
}: Props) {
  const [files, setFiles] = useState(initialFiles);
  const [active, setActive] = useState(ENTRY[kind]);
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

  function change(next: WebFiles) {
    setFiles(next);
    onChange?.(next);
  }

  async function run() {
    setLines([]);
    const { html, problems } = await buildPreview(kind, files);
    setLines(problems.map((text) => ({ level: "error", text })));
    if (html !== null) {
      setPreview((last) => ({ run: (last?.run ?? 0) + 1, html }));
    }
  }

  useEffect(() => {
    runRef.current = run;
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
    change(
      Object.fromEntries(
        Object.entries(files).filter(([file]) => file !== name),
      ),
    );
    setActive(ENTRY[kind]);
  }

  const handleMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
      runRef.current(),
    );
    // Show typing mistakes, but not missing types: there is no project here to look them up in.
    const ts = monaco.languages.typescript;
    for (const defaults of [ts.javascriptDefaults, ts.typescriptDefaults]) {
      defaults.setCompilerOptions({
        jsx: ts.JsxEmit.Preserve,
        target: ts.ScriptTarget.ESNext,
        allowJs: true,
        allowNonTsExtensions: true,
      });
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
              title="Run (Ctrl+Enter)"
              className="min-h-9 rounded-md border border-white/30 px-5 font-semibold text-white hover:border-white"
            >
              Run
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
              {!readOnly && name === active && name !== ENTRY[kind] && (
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
                placeholder={kind === "react" ? "Card.jsx" : "menu.js"}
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
            path={`web-${editorId}/${active}`}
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
            <p className="p-6 text-muted">Press Run to see your page here.</p>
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
