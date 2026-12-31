"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import { Plus, X } from "lucide-react";
import {
  buildPreview,
  ENTRY,
  STARTERS,
  type ConsoleLine,
  type WebFiles,
  type WebKind,
} from "@/lib/webPreview";

const KINDS: { value: WebKind; label: string }[] = [
  { value: "page", label: "HTML, CSS, JS" },
  { value: "react", label: "React" },
];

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

const storageKey = (kind: WebKind) => `folio-web-${kind}`;

function loadFiles(kind: WebKind): WebFiles {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(kind)) ?? "null");
    if (saved && typeof saved[ENTRY[kind]] === "string") return saved;
  } catch {}
  return STARTERS[kind];
}

/** Build a web page or a React app. Everything runs in the learner's own browser. */
export default function WebPlayground() {
  const [kind, setKind] = useState<WebKind>("page");
  const [files, setFiles] = useState<WebFiles>(() => loadFiles("page"));
  const [active, setActive] = useState(ENTRY.page);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [preview, setPreview] = useState<{ run: number; html: string } | null>(null);
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [notSaved, setNotSaved] = useState(false);
  const [version, setVersion] = useState(0); // a new editor after Reset
  const frameRef = useRef<HTMLIFrameElement>(null);
  const runRef = useRef<() => void>(() => {});

  function save(next: WebFiles) {
    setFiles(next);
    try {
      localStorage.setItem(storageKey(kind), JSON.stringify(next));
      setNotSaved(false);
    } catch {
      setNotSaved(true);
    }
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
      if (!data?.folioPreview || source !== frameRef.current?.contentWindow) return;
      const level: ConsoleLine["level"] = data.level in LINE_COLOR ? data.level : "log";
      setLines((all) => [...all, { level, text: String(data.text) }].slice(-200));
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  function show(next: WebKind, nextFiles: WebFiles) {
    setKind(next);
    setFiles(nextFiles);
    setActive(ENTRY[next]);
    setPreview(null);
    setLines([]);
    setAdding(false);
    setNotSaved(false);
  }

  function reset() {
    if (!window.confirm("Go back to the starter files? Your current code will be lost.")) return;
    try {
      localStorage.removeItem(storageKey(kind));
    } catch {}
    show(kind, STARTERS[kind]);
    setVersion((v) => v + 1);
  }

  function addFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    if (!FILE_NAME[kind].test(name)) {
      setAddError(kind === "react" ? "Use a name like Card.jsx or card.css" : "Use a name like menu.js or menu.css");
      return;
    }
    if (Object.hasOwn(files, name)) {
      setAddError("There is already a file with that name");
      return;
    }
    save({ ...files, [name]: "" });
    setActive(name);
    setAdding(false);
    setAddError("");
  }

  function removeFile(name: string) {
    if (!window.confirm(`Delete ${name}?`)) return;
    save(Object.fromEntries(Object.entries(files).filter(([file]) => file !== name)));
    setActive(ENTRY[kind]);
  }

  const handleMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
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
      defaults.setModeConfiguration({ ...defaults.modeConfiguration, diagnostics: true });
    }
  };

  return (
    <div className="grid gap-4 xl:h-[78vh] xl:grid-cols-2">
      <section
        aria-label="Code"
        className="flex h-[65vh] min-w-0 flex-col overflow-hidden rounded-lg bg-[#1e1e1e] text-sm text-white xl:h-auto"
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
          <select
            aria-label="What to build with"
            value={kind}
            onChange={(event) => {
              const next = event.target.value as WebKind;
              show(next, loadFiles(next));
            }}
            className="min-h-9 rounded border border-white/20 bg-transparent px-2"
          >
            {KINDS.map(({ value, label }) => (
              <option key={value} value={value} className="text-black">
                {label}
              </option>
            ))}
          </select>
          {notSaved && <span className="text-yellow-400">Not saved: your browser&apos;s storage is full or off</span>}
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={reset} className="min-h-9 rounded px-3 text-white/80 hover:bg-white/10">
              Reset
            </button>
            <button
              type="button"
              onClick={run}
              title="Run (Ctrl+Enter)"
              className="min-h-9 rounded-md bg-marker px-5 font-semibold text-ink hover:bg-marker/90"
            >
              Run
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center border-b border-white/10 px-2">
          {Object.keys(files).map((name) => (
            <span key={name} className={`flex items-center ${name === active ? "border-b-2 border-marker" : ""}`}>
              <button
                type="button"
                onClick={() => setActive(name)}
                aria-current={name === active ? "true" : undefined}
                className={`min-h-10 px-2 font-mono ${name === active ? "text-white" : "text-white/65 hover:text-white"}`}
              >
                {name}
              </button>
              {name === active && name !== ENTRY[kind] && (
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
          {adding ? (
            <form onSubmit={addFile} className="flex flex-wrap items-center gap-2 px-2 py-1">
              <input
                name="name"
                aria-label="File name"
                autoFocus
                placeholder={kind === "react" ? "Card.jsx" : "menu.js"}
                className="min-h-8 w-32 rounded border border-white/30 bg-transparent px-2 font-mono"
              />
              <button type="submit" className="min-h-8 rounded px-2 hover:bg-white/10">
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
            </form>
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
            key={version}
            height="100%"
            path={`web-${kind}-${version}/${active}`}
            language={LANGUAGE[active.split(".").pop()!]}
            defaultValue={files[active]}
            onChange={(code) => save({ ...files, [active]: code ?? "" })}
            onMount={handleMount}
            theme="vs-dark"
            options={{ minimap: { enabled: false }, fontSize: 14, automaticLayout: true, tabSize: 2 }}
          />
        </div>
      </section>

      <div className="flex h-[75vh] min-w-0 flex-col gap-4 xl:h-auto">
        <section aria-label="Preview" className="min-h-0 flex-1 overflow-hidden rounded-lg border border-line bg-white">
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
        <section aria-label="Console" className="flex h-40 shrink-0 flex-col rounded-lg bg-[#1e1e1e] text-sm">
          <h2 className="px-3 pt-2 font-medium text-white/70">Console</h2>
          <div aria-live="polite" className="min-h-0 flex-1 space-y-1 overflow-auto p-3 font-mono">
            {lines.length === 0 ? (
              <p className="text-white/60">Messages from console.log and errors appear here.</p>
            ) : (
              lines.map(({ level, text }, index) => (
                <pre key={index} className={`whitespace-pre-wrap break-words ${LINE_COLOR[level]}`}>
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
