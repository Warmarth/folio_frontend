"use client";

import Link from "next/link";
import { Empty, Loading, Notice, PageHeader } from "@/app/components/ui";
import PayoutAccount from "@/app/mentor/components/PayoutAccount";
import { mentorCourses } from "@/lib/api/paid";
import { naira, plural } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";

export default function MentorCoursesPage() {
  const { data, error, setData } = useLoad(mentorCourses.all);

  return (
    <>
      <PageHeader
        title="Your courses"
        actions={
          data?.videos_ready && (
            <Link href="/mentor/courses/new" className="btn btn-primary">
              New course
            </Link>
          )
        }
      >
        Sell your videos to every learner on Folio, or give them away.
      </PageHeader>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && (
        <div className="space-y-6">
          <PayoutAccount
            payout={data.payout}
            ready={data.payments_ready}
            onSaved={setData}
          />
          {data.courses.length === 0 && (
            <Empty>
              {data.videos_ready
                ? "You haven't made a course yet."
                : "Courses open once Folio's video storage is set up."}
            </Empty>
          )}
          <ul className="grid grid-cols-1 gap-3">
            {data.courses.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/mentor/courses/${course.id}`}
                  className="card block p-5 transition-colors hover:border-brand"
                >
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="mr-auto text-lg font-semibold break-words">
                      {course.title}
                    </span>
                    <span
                      className={`badge ${course.is_published ? "badge-pass" : "badge-plain"}`}
                    >
                      {course.is_published ? "Published" : "Hidden"}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    {course.price ? naira(course.price) : "Free"},{" "}
                    {plural(course.lesson_count, "lesson")}
                    {course.price > 0 || course.sales > 0
                      ? `, ${plural(course.sales, "sale")}, ${naira(course.earned)} earned`
                      : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
