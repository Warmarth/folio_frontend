"use client";

import { useRouter } from "next/navigation";
import { BackLink, PageHeader } from "@/app/components/ui";
import CourseForm from "@/app/mentor/components/CourseForm";
import { mentorCourses } from "@/lib/api/paid";
import { useLoad } from "@/lib/useLoad";

export default function NewCoursePage() {
  const router = useRouter();
  const { data } = useLoad(mentorCourses.all);

  return (
    <>
      <BackLink href="/mentor/courses">Your courses</BackLink>
      <PageHeader title="New course">
        You add the videos next. Learners see nothing until you publish.
      </PageHeader>
      <CourseForm
        cut={data?.cut}
        label="Save and add videos"
        onSave={async (fields) => {
          const course = await mentorCourses.create(fields);
          router.push(`/mentor/courses/${course.id}`);
        }}
      />
    </>
  );
}
