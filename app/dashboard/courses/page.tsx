"use client";

import Link from "next/link";
import { Empty, Loading, Notice, PageHeader } from "@/app/components/ui";
import { courses } from "@/lib/api/paid";
import { naira, plural } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";

export default function CoursesPage() {
  const { data, error } = useLoad(courses.all);

  return (
    <>
      <PageHeader title="Courses">
        Video courses made by Folio&apos;s mentors. Once you buy one, you can
        watch it as often as you like.
      </PageHeader>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}
      {data?.courses.length === 0 && (
        <Empty>No mentor has published a course yet. Look again soon.</Empty>
      )}
      <ul className="grid grid-cols-1 gap-3">
        {data?.courses.map((course) => (
          <li key={course.id}>
            <Link
              href={`/dashboard/courses/${course.id}`}
              className="card block p-5 transition-colors hover:border-brand"
            >
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="mr-auto text-lg font-semibold break-words">
                  {course.title}
                </span>
                <span
                  className={`badge ${course.owned ? "badge-pass" : "badge-plain"}`}
                >
                  {course.owned
                    ? "Yours"
                    : course.price
                      ? naira(course.price)
                      : "Free"}
                </span>
              </span>
              <span className="mt-1 block text-sm text-muted">
                {course.mentor_name ?? "A Folio mentor"},{" "}
                {plural(course.lesson_count, "lesson")}
              </span>
              <span className="mt-2 line-clamp-2 block max-w-[75ch] text-muted">
                {course.description}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
