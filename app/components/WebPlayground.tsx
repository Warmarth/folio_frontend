"use client";

import { useState } from "react";
import WebEditor from "./WebEditor";
import {
  parseFiles,
  STARTERS,
  WEB_LABEL,
  type WebFiles,
  type WebKind,
} from "@/lib/webPreview";

const storageKey = (kind: WebKind) => `folio-web-${kind}`;

function loadFiles(kind: WebKind): WebFiles {
  try {
    return (
      parseFiles(kind, localStorage.getItem(storageKey(kind))) ?? STARTERS[kind]
    );
  } catch {
    return STARTERS[kind];
  }
}

/** Build anything, with nothing graded. */
export default function WebPlayground() {
  const [kind, setKind] = useState<WebKind>("page");
  const [version, setVersion] = useState(0); // a new editor after Reset
  const [notSaved, setNotSaved] = useState(false);

  function save(files: WebFiles) {
    try {
      localStorage.setItem(storageKey(kind), JSON.stringify(files));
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
      localStorage.removeItem(storageKey(kind));
    } catch {}
    setVersion((v) => v + 1);
  }

  return (
    <WebEditor
      key={`${kind}-${version}`}
      kind={kind}
      files={loadFiles(kind)}
      onChange={save}
      left={
        <>
          <select
            aria-label="What to build with"
            value={kind}
            onChange={(event) => setKind(event.target.value as WebKind)}
            className="min-h-9 rounded border border-white/20 bg-transparent px-2"
          >
            {Object.entries(WEB_LABEL).map(([value, label]) => (
              <option key={value} value={value} className="text-black">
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
