"use client";

import dynamic from "next/dynamic";
import PlaygroundGate from "@/app/components/PlaygroundGate";
import { Loading, PageHeader } from "@/app/components/ui";

// Only in the browser: it starts from what was saved there.
const SqlPlayground = dynamic(() => import("@/app/components/SqlPlayground"), {
  ssr: false,
  loading: () => <Loading />,
});

export default function SqlPlaygroundPage() {
  return (
    <>
      <PageHeader title="SQL playground">
        Make your own tables and try any query on them. Each run starts from a
        fresh database, so you can&apos;t break anything.
      </PageHeader>
      <PlaygroundGate>
        <SqlPlayground />
      </PlaygroundGate>
    </>
  );
}
