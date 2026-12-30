"use client";

import { useEffect, useState } from "react";
import { progress } from "@/lib/api/serverRequests";
import ProgressView from "@/app/components/progreesview";
import { Loading, Notice, PageHeader } from "@/app/components/ui";
import { ProgressData } from "@/types/learners/progress";

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    progress
      .getMine()
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load your progress. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader title="Progress">
        Where you are, and what to do next.
      </PageHeader>
      {error && <Notice kind="error">{error}</Notice>}
      {!error && !data && <Loading />}
      {data && <ProgressView data={data} />}
    </>
  );
}
