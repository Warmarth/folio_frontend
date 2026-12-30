import { dateTime } from "@/lib/format";
import { TestsBadge } from "./ui";

export type SubmissionRow = {
  id: string;
  title: string;
  subtitle?: string;
  passed_tests: number;
  total_tests: number;
  is_completed: boolean;
  reviewed_at: string | null;
  submitted_at: string | null;
};

/** The list beside a submission, for learners and mentors. */
export default function SubmissionList({
  rows,
  selectedId,
  onSelect,
}: {
  rows: SubmissionRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (rows.length === 0) return null;
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {rows.map((row) => {
        const selected = selectedId === row.id;
        return (
          <li key={row.id}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => {
                onSelect(row.id);
                // On small screens the submission opens below the list.
                if (window.matchMedia("(max-width: 1023px)").matches)
                  document
                    .getElementById("submission-detail")
                    ?.scrollIntoView();
              }}
              className={`block w-full p-4 text-left focus-visible:-outline-offset-3 ${
                selected ? "bg-brand-soft" : "hover:bg-paper"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{row.title}</span>
                <TestsBadge
                  passed={row.passed_tests}
                  total={row.total_tests}
                  done={row.is_completed}
                />
              </span>
              {row.subtitle && (
                <span className="mt-0.5 block truncate text-sm">
                  {row.subtitle}
                </span>
              )}
              <span className="mt-0.5 flex justify-between gap-2 text-sm text-muted">
                {dateTime(row.submitted_at)}
                {row.reviewed_at && <span>Reviewed</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Pager({
  page,
  pages,
  hasPrev,
  hasNext,
  onChange,
}: {
  page: number;
  pages?: number;
  hasPrev: boolean;
  hasNext: boolean;
  onChange: (page: number) => void;
}) {
  if (!hasPrev && !hasNext) return null;
  return (
    <div className="mt-3 flex items-center justify-between text-sm">
      <button
        type="button"
        disabled={!hasPrev}
        onClick={() => onChange(page - 1)}
        className="btn btn-secondary"
      >
        Previous
      </button>
      <span className="text-muted">
        Page {page}
        {pages ? ` of ${pages}` : ""}
      </span>
      <button
        type="button"
        disabled={!hasNext}
        onClick={() => onChange(page + 1)}
        className="btn btn-secondary"
      >
        Next
      </button>
    </div>
  );
}
