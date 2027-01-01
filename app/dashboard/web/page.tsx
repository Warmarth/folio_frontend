"use client";

import dynamic from "next/dynamic";
import PlaygroundGate from "@/app/components/PlaygroundGate";
import { Loading, PageHeader } from "@/app/components/ui";

// Only in the browser: it starts from the files saved there.
const WebPlayground = dynamic(() => import("@/app/components/WebPlayground"), {
  ssr: false,
  loading: () => <Loading />,
});

export default function WebPlaygroundPage() {
  return (
    <>
      <PageHeader title="Web playground">
        Build a web page or a React app and see it live. Your files stay in this
        browser.
      </PageHeader>
      <PlaygroundGate>
        <WebPlayground />
      </PlaygroundGate>
    </>
  );
}
