import { MentorsResponse, MentorResponse } from "@/types/learners/mentorTypes";
import { ExerciseResponse, ExerciseData } from "@/types/learners/exerciseType";
import { SubmissionType, SubmitExerciseData } from "@/types/learners/submitExercise";
import { ProfileResponse, SingleProfile } from "@/types/learners/users";
import { MePesponse } from "@/types/learners/metype";
import { LearnerType } from "@/types/mentors/menteeType";
import {
  menteeExerciseData,
  menteeExerciseResponse,
} from "@/types/mentors/menteeExercise";
import {
  SubmissionDetailResponse,
  SubmissionFilter,
  SubmittedExerciseResponse,
} from "@/types/mentors/menteeSubmission";
import {
  CallTokenResponse,
  ChatMessageResponse,
  ChatMessagesResponse,
  MySubmissionDetailResponse,
  MySubmissionsResponse,
} from "@/types/learners/codeReview";
import { ProgressResponse } from "@/types/learners/progress";
import { MentorPerformanceResponse } from "@/types/mentors/performance";
import { GroupLearnersResponse } from "@/types/mentors/menteeType";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

/** What the API said when it refused, with its status code. */
export class RequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem("access_token");
  const isForm = options.body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new RequestError(
      body.message || `Request failed (${res.status})`,
      res.status,
    );
  }
  return res.json();
}

export function logout() {
  localStorage.removeItem("access_token");
}

export const mentors = {
  getMentor: (id: string) => request<MentorResponse>(`/api/all_mentors/${id}`),
  getMentors: () => request<MentorsResponse>(`/api/all_mentors`),
  getMentorStatus: (id: string) => request(`/api/mentor/${id}/status`),
  postMentorRequest: (id: string) =>
    request(`/api/mentor/${id}/request`, { method: "POST" }),
};

export const exercise = {
  getExercise: () => request<ExerciseResponse>("/api/exercises/all_exercise"),
  getExerciseById: (id: string) =>
    request<ExerciseData>(`/api/exercises/all_exercise/${id}`),
};

export const submitExerciseFunction = {
  postExercise: (id: string, data: SubmitExerciseData) =>
    request(`/api/submit/post_exercise/${id}`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  /** The passed submission, or null if this exercise is not solved yet. */
  getSubmitted: async (id: string): Promise<SubmissionType | null> => {
    try {
      const found = await request<{ data: SubmissionType | null }>(
        `/api/submit/submitted_exercise/${id}`,
      );
      return found.data;
    } catch (error) {
      if (error instanceof RequestError && error.status === 404) return null;
      throw error;
    }
  },
};

export const users = {
  getUser: (id: string) => request<SingleProfile>(`/api/all_profile/${id}`),
  getUsers: () => request<ProfileResponse>(`/api/all_profile`),
};

export const me = {
  getMe: () => request<MePesponse>(`/api/profile`),
  uploadProfile: (formdata: FormData) =>
    request(`/api/upload_image`, { method: "POST", body: formdata }),
};

export const learners = {
  getLearners: () => request<LearnerType[]>(`/api/mentor/all_active_mentee`),
};

export const mentorLearners = {
  getAll: () => request<GroupLearnersResponse>("/api/submit/mentor/learners"),
  remove: (id: string) =>
    request<{ message: string }>(`/api/submit/mentor/learners/${id}`, {
      method: "DELETE",
    }),
};

export const mentorExercise = {
  getExercise: () =>
    request<menteeExerciseResponse>("/api/exercises/all_exercise/mentor"),
  getExerciseById: (id: string) =>
    request<menteeExerciseData>(`/api/exercises/all_exercise/${id}`),
};

export const mentorSubmittedExercise = {
  getAllSubmitted: (filter: SubmissionFilter = "all", page = 1) =>
    request<SubmittedExerciseResponse>(
      `/api/submit/submitted_exercise?filter=${filter}&page=${page}`,
    ),
  getSubmission: (id: string) =>
    request<SubmissionDetailResponse>(`/api/submit/mentor/submission/${id}`),
  reviewSubmission: (id: string, comment: string) =>
    request<SubmissionDetailResponse>(
      `/api/submit/mentor/submission/${id}/review`,
      { method: "POST", body: JSON.stringify({ comment }) },
    ),
};

export const codeReview = {
  getMine: (page = 1) =>
    request<MySubmissionsResponse>(`/api/submit/my_submissions?page=${page}`),
  getOne: (id: string) =>
    request<MySubmissionDetailResponse>(`/api/submit/my_submissions/${id}`),
  getMessages: (id: string) =>
    request<ChatMessagesResponse>(`/api/submit/submission/${id}/messages`),
  sendMessage: (id: string, body: string) =>
    request<ChatMessageResponse>(`/api/submit/submission/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  getCallToken: (id: string, mode: "video" | "voice") =>
    request<CallTokenResponse>(`/api/submit/submission/${id}/call-token`, {
      method: "POST",
      body: JSON.stringify({ mode }),
    }),
};
export const progress = {
  getMine: () => request<ProgressResponse>("/api/submit/my_progress"),
};

export const mentorPerformance = {
  get: () =>
    request<MentorPerformanceResponse>("/api/submit/mentor/performance"),
};
