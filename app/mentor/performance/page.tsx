"use client";

import { useEffect, useState } from "react";
import { mentorPerformance } from "@/lib/api/serverRequests";
import MentorPerformanceView from "@/app/mentor/components/preformance";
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
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Performance</h2>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!error && !data && <p className="text-sm text-slate-500">Loading...</p>}
      {data && <MentorPerformanceView data={data} />}
    </div>
  );
}
