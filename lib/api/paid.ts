import { request } from "./serverRequests";

export type PlaygroundPlan = {
  price: number | null; // null: free for this person
  days: number;
  until: string | null;
  locked: boolean;
};

export type CourseSummary = {
  id: string;
  title: string;
  description: string;
  price: number;
  mentor_name: string | null;
  lesson_count: number;
};
export type ShopCourse = CourseSummary & { owned: boolean };
export type LearnerCourse = ShopCourse & {
  lessons: { id: string; title: string }[];
};

export type MentorCourse = CourseSummary & {
  is_published: boolean;
  sales: number;
  earned: number;
  lessons: {
    id: string;
    title: string;
    size: number;
    uploaded_at: string | null;
  }[];
};
export type Payout = {
  bank_name: string;
  account_name: string;
  last_digits: string;
};
export type MentorCourses = {
  courses: MentorCourse[];
  payout: Payout | null;
  cut: number;
  videos_ready: boolean;
  payments_ready: boolean;
};
export type CourseFields = {
  title: string;
  description: string;
  price: number;
};
type Account = { bank_code: string; account_number: string };

const send = <T>(method: string, path: string, body?: object) =>
  request<T>(path, { method, body: body && JSON.stringify(body) });

/** Goes to Paystack's page. An empty address means it was paid already. */
async function pay(path: string) {
  const { url } = await send<{ url: string | null }>("POST", path);
  if (url) window.location.assign(url);
  else window.location.reload();
}

export const billing = {
  playground: () => request<PlaygroundPlan>("/api/billing/playground"),
  payPlayground: () => pay("/api/billing/playground"),
  check: (id: string) =>
    send<{ status: "paid" | "waiting" | "failed"; course_id: string | null }>(
      "POST",
      `/api/billing/check/${encodeURIComponent(id)}`,
    ),
};

export const courses = {
  all: () => request<{ courses: ShopCourse[] }>("/api/courses"),
  one: (id: string) => request<LearnerCourse>(`/api/courses/${id}`),
  pay: (id: string) => pay(`/api/courses/${id}/pay`),
  video: (id: string, lesson: string) =>
    request<{ url: string }>(`/api/courses/${id}/lessons/${lesson}/video`),
};

/** Sends a video straight to storage. fetch cannot report how far an upload is. */
function upload(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const failed = () =>
      reject(new Error("The upload stopped. Check your connection and retry."));
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (event) =>
      onProgress(Math.floor((100 * event.loaded) / event.total));
    xhr.onload = () => (xhr.status < 300 ? resolve() : failed());
    xhr.onerror = xhr.onabort = failed;
    xhr.send(file);
  });
}

const MINE = "/api/courses/mine";

export const mentorCourses = {
  all: () => request<MentorCourses>(MINE),
  one: (id: string) => request<MentorCourse>(`${MINE}/${id}`),
  create: (fields: CourseFields) => send<MentorCourse>("POST", MINE, fields),
  change: (
    id: string,
    fields: Partial<CourseFields & { is_published: boolean }>,
  ) => send<MentorCourse>("PATCH", `${MINE}/${id}`, fields),
  remove: (id: string) => send("DELETE", `${MINE}/${id}`),

  async addLesson(
    id: string,
    title: string,
    file: File,
    onProgress: (percent: number) => void,
  ) {
    const lessons = `${MINE}/${id}/lessons`;
    const lesson = await send<{ id: string; upload_url: string }>(
      "POST",
      lessons,
      { title, type: file.type, size: file.size },
    );
    try {
      await upload(lesson.upload_url, file, onProgress);
      return await send<MentorCourse>("POST", `${lessons}/${lesson.id}/finish`);
    } catch (error) {
      await send("DELETE", `${lessons}/${lesson.id}`).catch(() => {});
      throw error;
    }
  },
  removeLesson: (id: string, lesson: string) =>
    send<MentorCourse>("DELETE", `${MINE}/${id}/lessons/${lesson}`),

  banks: () =>
    request<{ banks: { code: string; name: string }[] }>("/api/courses/banks"),
  accountName: (account: Account) =>
    send<{ account_name: string }>("POST", "/api/courses/payout/name", account),
  savePayout: (account: Account) =>
    send<MentorCourses>("PUT", "/api/courses/payout", account),
};
