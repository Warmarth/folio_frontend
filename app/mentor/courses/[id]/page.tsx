"use client";

import { useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BackLink, Loading, Notice, PageHeader } from "@/app/components/ui";
import CourseForm from "@/app/mentor/components/CourseForm";
import Lessons from "@/app/mentor/components/Lessons";
import { mentorCourses } from "@/lib/api/paid";
import { useAction } from "@/lib/useAction";
import { useLoad } from "@/lib/useLoad";

export default function EditCoursePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const load = useCallback(() => mentorCourses.one(id), [id]);
  const { data: course, error, setData } = useLoad(load);
  const { data: mine } = useLoad(mentorCourses.all);
  const action = useAction();
  const [saved, setSaved] = useState("");

  function publish(is_published: boolean) {
    setSaved("");
    action.run(async () => {
      setData(await mentorCourses.change(id, { is_published }));
      setSaved(
        is_published
          ? "Published. Learners can find it now."
          : "Hidden. Learners who bought it can still watch.",
      );
    });
  }

  function remove() {
    if (window.confirm("Delete this course and all its videos for good?"))
      action.run(async () => {
        await mentorCourses.remove(id);
        router.push("/mentor/courses");
      });
  }

  return (
    <>
      <BackLink href="/mentor/courses">Your courses</BackLink>
      {error && <Notice kind="error">{error}</Notice>}
      {!course && !error && <Loading />}
      {course && (
        <div className="space-y-8">
          <div>
            <PageHeader
              title={course.title}
              actions={
                <div className="flex gap-2">
                  {course.sales === 0 && (
                    <button
                      type="button"
                      disabled={action.busy}
                      onClick={remove}
                      className="btn btn-quiet"
                    >
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={action.busy}
                    onClick={() => publish(!course.is_published)}
                    className={`btn ${course.is_published ? "btn-secondary" : "btn-primary"}`}
                  >
                    {course.is_published ? "Hide from learners" : "Publish"}
                  </button>
                </div>
              }
            />
            {action.error && <Notice kind="error">{action.error}</Notice>}
            {saved && <Notice kind="success">{saved}</Notice>}
          </div>
          <Lessons course={course} onChange={setData} />
          <section>
            <h2 className="mb-3 text-xl font-bold">Details</h2>
            <CourseForm
              start={course}
              cut={mine?.cut}
              label="Save changes"
              onSave={async (fields) => {
                setSaved("");
                setData(await mentorCourses.change(id, fields));
                setSaved("Your changes are saved.");
              }}
            />
          </section>
        </div>
      )}
    </>
  );
}
