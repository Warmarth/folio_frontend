import Link from "next/link";
import { cap } from "@/lib/format";

/** The wordmark. Set `onDark` on the coloured panels. */
export function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="text-2xl font-bold tracking-tight">
      fol
      <span className={onDark ? "text-marker" : "text-brand"}>io</span>
    </span>
  );
}

export function PageHeader({
  title,
  children,
  actions,
}: {
  title: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance">
          {title}
        </h1>
        {children && <p className="mt-2 max-w-[65ch] text-muted">{children}</p>}
      </div>
      {actions}
    </header>
  );
}

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <Link
      href={href}
      className="mb-5 inline-block text-sm font-semibold text-muted hover:text-ink"
    >
      <span aria-hidden="true">←</span> {children}
    </Link>
  );
}

export function Avatar({
  name,
  src,
  className = "h-10 w-10 text-base",
}: {
  name?: string | null;
  src?: string | null;
  className?: string;
}) {
  const shape = `shrink-0 rounded-full ${className}`;
  if (src) return <img src={src} alt="" className={`${shape} object-cover`} />;
  return (
    <span
      aria-hidden="true"
      className={`${shape} flex items-center justify-center bg-brand-soft font-bold text-brand-dark`}
    >
      {name?.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** A box for "nothing here yet", with what to do next. */
export function Empty({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-muted/50 px-6 py-10 text-center text-muted">
      <div className="mx-auto max-w-[48ch]">{children}</div>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({
  kind,
  children,
}: {
  kind: "error" | "success";
  children: React.ReactNode;
}) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-md px-4 py-3 text-sm font-medium ${
        kind === "error" ? "bg-fail-soft text-fail" : "bg-pass-soft text-pass"
      }`}
    >
      {children}
    </div>
  );
}

export function Loading({ children = "Loading..." }: { children?: string }) {
  return (
    <p role="status" className="py-6 text-muted">
      {children}
    </p>
  );
}

/** One row of numbers in a single card, instead of many small cards. */
export function Stats({
  items,
}: {
  items: {
    label: string;
    value: string | number;
    note?: string;
    href?: string;
  }[];
}) {
  return (
    <dl className="card grid grid-cols-2 gap-px overflow-hidden bg-line lg:grid-cols-4">
      {items.map(({ label, value, note, href }) => (
        <div key={label} className="flex flex-col bg-surface p-5">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
            {value}
          </dd>
          {note && <dd className="mt-1 text-sm text-muted">{note}</dd>}
          {href && (
            <dd className="mt-2 text-sm">
              <Link href={href} className="link">
                Open
              </Link>
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

const LEVELS: Record<string, string> = {
  easy: "badge-pass",
  medium: "badge-warn",
  hard: "badge-fail",
};

export function LevelBadge({ level }: { level: string }) {
  return (
    <span className={`badge ${LEVELS[level] ?? "badge-plain"}`}>
      {cap(level)}
    </span>
  );
}

/** Shows "3/4 tests", or "Passed" when the exercise has no tests. Green once it passes. */
export function TestsBadge({
  passed,
  total,
  done,
}: {
  passed: number;
  total: number;
  done: boolean;
}) {
  return (
    <span className={`badge ${done ? "badge-pass" : "badge-fail"}`}>
      {total > 0 ? `${passed}/${total} tests` : done ? "Passed" : "Not passed"}
    </span>
  );
}

export function ExerciseRow({
  href,
  title,
  description,
  level,
  xp,
  kind,
}: {
  href: string;
  title: string;
  description?: string;
  level?: string;
  xp?: number;
  kind?: string; // such as SQL or Go
}) {
  return (
    <Link
      href={href}
      className="card block p-5 transition-colors hover:border-brand"
    >
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="mr-auto text-lg font-semibold">{title}</span>
        {kind && <span className="badge badge-brand">{kind}</span>}
        {level && <LevelBadge level={level} />}
        {xp !== undefined && <span className="badge badge-plain">{xp} XP</span>}
      </span>
      {description && (
        <span className="mt-1.5 line-clamp-2 block max-w-[75ch] text-muted">
          {description}
        </span>
      )}
    </Link>
  );
}
