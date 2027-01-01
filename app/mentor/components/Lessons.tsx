"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Notice } from "@/app/components/ui";
import { mentorCourses, type MentorCourse } from "@/lib/api/paid";
import { useAction } from "@/lib/useAction";

const size = (bytes: number) =>
  bytes < 1e6
    ? `${Math.ceil(bytes / 1e3)} KB`
    : bytes < 1e9
      ? `${Math.round(bytes / 1e6)} MB`
      : `${(bytes / 1e9).toFixed(1)} GB`;

/** The videos of a course, and adding another one. */
export default function Lessons({
  course,
  onChange,
}: {
  course: MentorCourse;
  onChange: (course: MentorCourse) => void;
}) {
  const [title, setTitle] = useState("");
  const [percent, setPercent] = useState<number | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const action = useAction();
  const uploading = percent !== null;

  // Leaving now would lose the upload.
  useEffect(() => {
    if (!uploading) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [uploading]);

  function add(event: FormEvent) {
    event.preventDefault();
    const video = file.current?.files?.[0];
    if (!video) return;
    action.run(async () => {
      setPercent(0);
      try {
        onChange(
          await mentorCourses.addLesson(course.id, title, video, setPercent),
        );
        setTitle("");
        if (file.current) file.current.value = "";
      } finally {
        setPercent(null);
      }
    });
  }

  function remove(id: string, name: string) {
    if (window.confirm(`Remove "${name}"? The video is deleted for good.`))
      action.run(async () =>
        onChange(await mentorCourses.removeLesson(course.id, id)),
      );
  }

  return (
    <section className="max-w-2xl">
      <h2 className="mb-3 text-xl font-bold">Lessons</h2>
      {course.lessons.length > 0 && (
        <ol className="card mb-4 divide-y divide-line">
          {course.lessons.map((lesson, i) => (
            <li key={lesson.id} className="flex items-center gap-4 px-5 py-3">
              <span className="min-w-0 flex-1 break-words">
                {i + 1}. {lesson.title}
                <span className="block text-sm text-muted">
                  {lesson.uploaded_at
                    ? size(lesson.size)
                    : "This upload didn't finish. Remove it and try again."}
                </span>
              </span>
              <button
                type="button"
                disabled={action.busy}
                onClick={() => remove(lesson.id, lesson.title)}
                aria-label={`Remove ${lesson.title}`}
                className="btn btn-quiet"
              >
                Remove
              </button>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={add} className="card space-y-4 p-5">
        <div>
          <label htmlFor="lesson" className="label">
            Lesson title
          </label>
          <input
            id="lesson"
            required
            maxLength={200}
            disabled={uploading}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="video" className="label">
            Video
          </label>
          <input
            id="video"
            ref={file}
            type="file"
            required
            disabled={uploading}
            accept="video/mp4,video/webm"
            className="input"
          />
          <p className="hint">MP4 or WebM, up to 1 GB.</p>
        </div>
        {action.error && <Notice kind="error">{action.error}</Notice>}
        {uploading ? (
          <div>
            <progress
              value={percent}
              max={100}
              aria-label="Upload"
              className="h-3 w-full accent-brand"
            />
            <p className="text-sm text-muted">
              {percent < 100
                ? `${percent}% sent. Keep this page open.`
                : "Checking the video..."}
            </p>
          </div>
        ) : (
          <button
            type="submit"
            disabled={action.busy}
            className="btn btn-primary"
          >
            Add lesson
          </button>
        )}
      </form>
    </section>
  );
}
