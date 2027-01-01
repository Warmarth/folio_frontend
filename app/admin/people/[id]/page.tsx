"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BackLink,
  Empty,
  Loading,
  Notice,
  PageHeader,
  Stats,
} from "@/app/components/ui";
import { admin } from "@/lib/api/admin";
import { cap, shortDate } from "@/lib/format";
import LatestWork from "../../LatestWork";
import { useLoad } from "../../useLoad";

export default function PersonPage() {
  const { id } = useParams<{ id: string }>();
  const load = useCallback(() => admin.person(id), [id]);
  const { data: person, error, setData } = useLoad(load);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!person) return <Loading />;

  const name = person.name || person.email;
  const isMentor = person.role === "mentor";
  const { total, passed, reviewed } = person.submissions;

  async function change(suspended: boolean) {
    const question = suspended
      ? `Suspend ${name}? They are signed out and cannot get back in until you restore them. Nothing of theirs is deleted.`
      : `Let ${name} back in?`;
    if (!window.confirm(question)) return;
    setBusy(true);
    setProblem("");
    try {
      setData(await admin.setSuspended(id, suspended));
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <BackLink href="/admin/people">People</BackLink>
      <PageHeader
        title={name}
        actions={
          <button
            type="button"
            disabled={busy}
            onClick={() => change(!person.suspended_at)}
            className={`btn ${person.suspended_at ? "btn-primary" : "btn-danger"}`}
          >
            {person.suspended_at ? "Let them back in" : "Suspend account"}
          </button>
        }
      >
        {cap(person.role)}, {person.email}. Joined {shortDate(person.joined_at)}
        .
      </PageHeader>

      <div className="space-y-10">
        {problem && <Notice kind="error">{problem}</Notice>}
        {person.suspended_at && (
          <Notice kind="error">
            Suspended since {shortDate(person.suspended_at)}.
          </Notice>
        )}
        {person.bio && <p className="max-w-[65ch]">{person.bio}</p>}

        <Stats
          items={
            isMentor
              ? [
                  { label: "Exercises made", value: person.exercises ?? 0 },
                  { label: "Submissions received", value: total },
                  { label: "Reviewed", value: reviewed },
                  { label: "Waiting for review", value: total - reviewed },
                ]
              : [
                  { label: "XP", value: person.total_xp },
                  { label: "Submissions", value: total },
                  { label: "Passed", value: passed },
                  { label: "Waiting for review", value: total - reviewed },
                ]
          }
        />

        <section>
          <h2 className="mb-3 text-xl font-bold">
            {isMentor ? "Learners" : "Mentors"}
          </h2>
          {person.partners.length === 0 ? (
            <Empty>{isMentor ? "No learners yet." : "No mentor yet."}</Empty>
          ) : (
            <ul className="card divide-y divide-line">
              {person.partners.map((partner) => (
                <li
                  key={partner.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4"
                >
                  <Link
                    href={`/admin/people/${partner.id}`}
                    className="link mr-auto"
                  >
                    {partner.name || "No name yet"}
                  </Link>
                  <span
                    className={`badge ${partner.status === "active" ? "badge-pass" : "badge-warn"}`}
                  >
                    {partner.status === "active" ? "Active" : "Waiting"}
                  </span>
                  <span className="text-sm text-muted">
                    Since {shortDate(partner.since)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">Latest submissions</h2>
          <LatestWork items={person.latest} />
        </section>
      </div>
    </>
  );
}
