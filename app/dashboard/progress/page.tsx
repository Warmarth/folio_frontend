"use client";

import { useEffect, useState } from "react";
import { progress } from "@/lib/api/serverRequests";
import ProgressView from "@/app/components/progreesview";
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
    <main className="min-h-screen bg-[#f3efe3] p-8">
      <h1 className="text-3xl font-serif">Progress</h1>
      <p className="mt-2 text-black/60">
        Where you are, what to do next, and how it's going.
      </p>

      <div className="mt-6">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!error && !data && <p className="text-sm text-black/50">Loading...</p>}
        {data && <ProgressView data={data} />}
      </div>
    </main>
  );
}
