"use client";

import { useState } from "react";
import WebEditor from "./WebEditor";
import {
  parseFiles,
  STARTERS,
  TYPED_STARTER,
  WEB_LABEL,
  type WebFiles,
  type WebKind,
} from "@/lib/webPreview";

const CHOICES: {
  id: string; // also names the saved files
  label: string;
  kind: WebKind;
  starter: WebFiles;
}[] = [
  { id: "page", label: WEB_LABEL.page, kind: "page", starter: STARTERS.page },
  {
    id: "react",
    label: WEB_LABEL.react,
    kind: "react",
    starter: STARTERS.react,
  },
  {
    id: "react-ts",
    label: "React with TypeScript",
    kind: "react",
    starter: TYPED_STARTER,
  },
];

const storageKey = (id: string) => `folio-web-${id}`;

function loadFiles({ id, kind, starter }: (typeof CHOICES)[number]): WebFiles {
  try {
    return parseFiles(kind, localStorage.getItem(storageKey(id))) ?? starter;
  } catch {
    return starter;
  }
}

/** Build anything, with nothing graded. */
export default function WebPlayground() {
  const [choice, setChoice] = useState(CHOICES[0]);
  const [version, setVersion] = useState(0); // a new editor after Reset
  const [notSaved, setNotSaved] = useState(false);

  function save(files: WebFiles) {
    try {
      localStorage.setItem(storageKey(choice.id), JSON.stringify(files));
      setNotSaved(false);
    } catch {
      setNotSaved(true);
    }
  }

  function reset() {
    if (
      !window.confirm(
        "Go back to the starter files? Your current code will be lost.",
      )
    )
      return;
    try {
      localStorage.removeItem(storageKey(choice.id));
    } catch {}
    setVersion((v) => v + 1);
  }

  return (
    <WebEditor
      key={`${choice.id}-${version}`}
      kind={choice.kind}
      files={loadFiles(choice)}
      onChange={save}
      left={
        <>
          <select
            aria-label="What to build with"
            value={choice.id}
            onChange={(event) =>
              setChoice(CHOICES.find(({ id }) => id === event.target.value)!)
            }
            className="min-h-9 rounded border border-white/20 bg-transparent px-2"
          >
            {CHOICES.map(({ id, label }) => (
              <option key={id} value={id} className="text-black">
                {label}
              </option>
            ))}
          </select>
          {notSaved && (
            <span className="text-yellow-400">
              Not saved: your browser&apos;s storage is full or off
            </span>
          )}
          <button
            type="button"
            onClick={reset}
            className="min-h-9 rounded px-3 text-white/80 hover:bg-white/10"
          >
            Reset
          </button>
        </>
      }
    />
  );
}
