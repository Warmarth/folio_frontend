"use client";

import { Loading, Notice, PageHeader, Stats } from "@/app/components/ui";
import { admin } from "@/lib/api/admin";
import LatestWork from "./LatestWork";
import { useLoad } from "@/lib/useLoad";

export default function AdminOverviewPage() {
  const { data, error } = useLoad(admin.overview);

  return (
    <>
      <PageHeader title="Overview">
        What learners and mentors are doing on Folio.
      </PageHeader>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && (
        <div className="space-y-10">
          <section>
            <h2 className="mb-3 text-xl font-bold">Folio today</h2>
            <Stats
              items={[
                {
                  label: "Learners",
                  value: data.learners,
                  href: "/admin/people?role=learner",
                },
                {
                  label: "Mentors",
                  value: data.mentors,
                  href: "/admin/people?role=mentor",
                },
                { label: "Waiting for a review", value: data.waiting.reviews },
                {
                  label: "Waiting for a mentor to accept",
                  value: data.waiting.requests,
                },
              ]}
            />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-bold">The last 7 days</h2>
            <Stats
              items={[
                { label: "New people", value: data.week.new_people },
                {
                  label: "Learners who submitted",
                  value: data.week.active_learners,
                },
                { label: "Submissions", value: data.week.submissions },
                { label: "Passed", value: data.week.passed },
              ]}
            />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-bold">Latest submissions</h2>
            <LatestWork items={data.latest} />
          </section>
        </div>
      )}
    </>
  );
}
