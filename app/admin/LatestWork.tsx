import Link from "next/link";
import { Empty } from "@/app/components/ui";
import type { AdminSubmission } from "@/lib/api/admin";
import { dateTime } from "@/lib/format";

/** The newest submissions, with whether a mentor has looked at each. */
export default function LatestWork({ items }: { items: AdminSubmission[] }) {
  if (items.length === 0) return <Empty>No submissions yet.</Empty>;
  return (
    <ul className="card divide-y divide-line">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-4"
        >
          <span className="mr-auto min-w-0">
            <span className="block font-semibold">{item.exercise_name}</span>
            <span className="block text-sm text-muted">
              <Link href={`/admin/people/${item.learner_id}`} className="link">
                {item.learner_name || "No name yet"}
              </Link>
              , {dateTime(item.submitted_at)}
            </span>
          </span>
          <span
            className={`badge ${item.is_completed ? "badge-pass" : "badge-fail"}`}
          >
            {item.is_completed ? "Passed" : "Not passed"}
          </span>
          <span
            className={`badge ${item.reviewed_at ? "badge-plain" : "badge-warn"}`}
          >
            {item.reviewed_at ? "Reviewed" : "Waiting for review"}
          </span>
        </li>
      ))}
    </ul>
  );
}
