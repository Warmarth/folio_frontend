import { LearnerStatus } from "@/types/mentors/performance";

const STATUS: Record<LearnerStatus, { label: string; style: string }> = {
  stuck: { label: "Stuck", style: "badge-fail" },
  inactive: { label: "Inactive", style: "badge-warn" },
  not_started: { label: "Not started", style: "badge-plain" },
  on_track: { label: "On track", style: "badge-pass" },
};

export default function StatusBadge({ status }: { status: LearnerStatus }) {
  const { label, style } = STATUS[status];
  return <span className={`badge ${style}`}>{label}</span>;
}
