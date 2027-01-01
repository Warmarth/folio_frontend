"use client";

import { useEffect, useId, useRef } from "react";
import Editor from "@monaco-editor/react";

/** A box for SQL. Ctrl+Enter, or Cmd+Enter on a Mac, runs it. */
export default function SqlEditor({
  label,
  value,
  onChange,
  onRun,
  left,
  right,
  className = "h-64",
}: {
  label: string;
  value: string;
  onChange: (sql: string) => void;
  onRun?: () => void;
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  const id = useId();
  const run = useRef(onRun);
  useEffect(() => {
    run.current = onRun;
  });

  return (
    <section
      aria-label={label}
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg bg-[#1e1e1e] text-sm text-white ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <span className="font-semibold">{label}</span>
        {left}
        <div className="ml-auto flex items-center gap-2">{right}</div>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          path={`sql-${id}.sql`}
          language="sql"
          value={value}
          onChange={(sql) => onChange(sql ?? "")}
          onMount={(editor, monaco) =>
            editor.addAction({
              id: "run-sql",
              label: "Run",
              keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
              run: () => run.current?.(),
            })
          }
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            automaticLayout: true,
            tabSize: 2,
            scrollBeyondLastLine: false,
            wordWrap: "on",
            padding: { top: 12 },
            ariaLabel: label,
          }}
        />
      </div>
    </section>
  );
}
