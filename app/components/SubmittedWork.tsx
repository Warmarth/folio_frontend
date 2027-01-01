"use client";

import dynamic from "next/dynamic";
import { isWebKind, parseFiles, WEB_LABEL } from "@/lib/webPreview";
import { Loading } from "./ui";

const WebEditor = dynamic(() => import("./WebEditor"), {
  ssr: false,
  loading: () => <Loading />,
});

/** What a learner handed in: a page to open, or their code as text. */
export default function SubmittedWork({
  mode,
  answer,
}: {
  mode?: string;
  answer: string;
}) {
  // SQL and other code are text.
  const files = isWebKind(mode) ? parseFiles(mode, answer) : null;
  if (!files || !isWebKind(mode))
    return <pre className="code-block max-h-[32rem]">{answer}</pre>;
  return (
    <WebEditor
      kind={mode}
      files={files}
      readOnly
      left={<span className="text-white/70">{WEB_LABEL[mode]}</span>}
      layout="stacked"
    />
  );
}
