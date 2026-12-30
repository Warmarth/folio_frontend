"use client";

import { useEffect, useState } from "react";
import { mentorPerformance } from "@/lib/api/serverRequests";
import MentorPerformanceView from "@/app/mentor/components/preformance";
import { Loading, Notice, PageHeader } from "@/app/components/ui";
import { plural } from "@/lib/format";
import { MentorPerformanceData } from "@/types/mentors/performance";

export default function MentorPerformancePage() {
  const [data, setData] = useState<MentorPerformanceData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    mentorPerformance
      .get()
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load performance. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader title="Performance">
        {data
          ? `${plural(data.graded, "graded submission")} across ${plural(data.exercises, "exercise")}.`
          : undefined}
      </PageHeader>
      {error && <Notice kind="error">{error}</Notice>}
      {!error && !data && <Loading />}
      {data && <MentorPerformanceView data={data} />}
    </>
  );
}
