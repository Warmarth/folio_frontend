"use client";

import { FormEvent, Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Empty, Loading, Notice, PageHeader } from "@/app/components/ui";
import { admin, type PeopleFilter } from "@/lib/api/admin";
import { cap, daysAgo, shortDate } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";

const FILTERS: { value: PeopleFilter; label: string }[] = [
  { value: "", label: "Everyone" },
  { value: "learner", label: "Learners" },
  { value: "mentor", label: "Mentors" },
  { value: "suspended", label: "Suspended" },
];

function People() {
  const asked = useSearchParams().get("role");
  const [role, setRole] = useState<PeopleFilter>(
    FILTERS.find(({ value }) => value === asked)?.value ?? "",
  );
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(
    () => admin.people(role, search, page),
    [role, search, page],
  );
  const { data, error, loading } = useLoad(load);

  function find(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(typed.trim());
  }

  return (
    <>
      <PageHeader title="People">
        Everyone who learns or teaches on Folio.
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Show">
          {FILTERS.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={role === value}
              onClick={() => {
                setRole(value);
                setPage(1);
              }}
              className={`btn ${role === value ? "btn-primary" : "btn-secondary"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <form onSubmit={find} role="search" className="flex gap-2 sm:ml-auto">
          <input
            type="search"
            aria-label="Name or email"
            placeholder="Name or email"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="input"
          />
          <button type="submit" className="btn btn-secondary">
            Search
          </button>
        </form>
      </div>

      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && (
        <div aria-busy={loading} className={loading ? "opacity-60" : ""}>
          <p className="mb-3 text-sm text-muted">
            {data.total === 1 ? "1 person" : `${data.total} people`}
          </p>
          {data.people.length === 0 ? (
            <Empty>Nobody matches. Try another name or filter.</Empty>
          ) : (
            <ul className="card divide-y divide-line">
              {data.people.map((person) => (
                <li key={person.id}>
                  <Link
                    href={`/admin/people/${person.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-paper"
                  >
                    <span className="mr-auto min-w-0">
                      <span className="block font-semibold">
                        {person.name || "No name yet"}
                      </span>
                      <span className="block break-all text-sm text-muted">
                        {person.email}
                      </span>
                    </span>
                    {person.suspended_at && (
                      <span className="badge badge-fail">Suspended</span>
                    )}
                    <span className="badge badge-plain">
                      {cap(person.role)}
                    </span>
                    <span className="w-full text-sm text-muted sm:w-52 sm:text-right">
                      Joined {shortDate(person.joined_at)}
                      <br />
                      Last active {daysAgo(person.last_active_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data.pages > 1 && (
            <nav
              aria-label="Pages"
              className="mt-5 flex items-center justify-center gap-4"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <span className="text-sm text-muted">
                Page {data.page} of {data.pages}
              </span>
              <button
                type="button"
                disabled={page >= data.pages}
                onClick={() => setPage(page + 1)}
                className="btn btn-secondary"
              >
                Next
              </button>
            </nav>
          )}
        </div>
      )}
    </>
  );
}

export default function PeoplePage() {
  return (
    <Suspense fallback={<Loading />}>
      <People />
    </Suspense>
  );
}
