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
        Make your tables and run them to see them. Then write a query and see
        its result underneath. Every run starts fresh, so you can&apos;t break
        anything.
      </PageHeader>
      <PlaygroundGate>
        <SqlPlayground />
      </PlaygroundGate>
    </>
  );
}
