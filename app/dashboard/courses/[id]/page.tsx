"use client";

import { useCallback, useState } from "react";
import { useParams } from "next/navigation";
import { BackLink, Loading, Notice, PageHeader } from "@/app/components/ui";
import { courses } from "@/lib/api/paid";
import { naira, plural } from "@/lib/format";
import { useAction } from "@/lib/useAction";
import { useLoad } from "@/lib/useLoad";

export default function CoursePage() {
  const { id } = useParams<{ id: string }>();
  const load = useCallback(() => courses.one(id), [id]);
  const { data: course, error } = useLoad(load);
  const pay = useAction();
  const player = useAction();
  const [watching, setWatching] = useState<{ id: string; url: string }>();

  const watch = (lesson: string) =>
    player.run(async () => {
      const { url } = await courses.video(id, lesson);
      setWatching({ id: lesson, url });
    });

  return (
    <>
      <BackLink href="/dashboard/courses">All courses</BackLink>
      {error && <Notice kind="error">{error}</Notice>}
      {!course && !error && <Loading />}
      {course && (
        <>
          <PageHeader title={course.title}>
            {course.mentor_name ?? "A Folio mentor"},{" "}
            {plural(course.lesson_count, "lesson")}
          </PageHeader>
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[2fr_1fr]">
            <div className="min-w-0 space-y-6">
              {watching && (
                <video
                  key={watching.id}
                  src={watching.url}
                  controls
                  autoPlay
                  playsInline
                  controlsList="nodownload"
                  className="aspect-video w-full rounded-lg bg-black"
                />
              )}
              <p className="max-w-[65ch] break-words whitespace-pre-wrap">
                {course.description}
              </p>
            </div>

            <section className="card p-5">
              {!course.owned && (
                <div className="mb-5 space-y-3 border-b border-line pb-5">
                  <p className="text-3xl font-bold tracking-tight">
                    {naira(course.price)}
                  </p>
                  <button
                    type="button"
                    disabled={pay.busy}
                    onClick={() => pay.run(() => courses.pay(id))}
                    className="btn btn-primary w-full"
                  >
                    {pay.busy ? "Opening Paystack..." : "Buy this course"}
                  </button>
                  <p className="text-sm text-muted">
                    You pay once, on Paystack&apos;s page.
                  </p>
                  {pay.error && <Notice kind="error">{pay.error}</Notice>}
                </div>
              )}
              <h2 className="mb-2 font-bold">Lessons</h2>
              {player.error && <Notice kind="error">{player.error}</Notice>}
              <ol className="list-decimal space-y-1 pl-6">
                {course.lessons.map((lesson) => (
                  <li key={lesson.id} className="break-words">
                    {course.owned ? (
                      <button
                        type="button"
                        disabled={player.busy}
                        onClick={() => watch(lesson.id)}
                        aria-current={watching?.id === lesson.id || undefined}
                        className={`min-h-10 text-left ${watching?.id === lesson.id ? "font-bold" : "link"}`}
                      >
                        {lesson.title}
                      </button>
                    ) : (
                      <span className="block py-1.5">{lesson.title}</span>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}
    </>
  );
}
