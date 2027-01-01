import { useSyncExternalStore } from "react";

// Kept apart from the learner and mentor sign-in, so one never replaces the other.
const TOKEN_KEY = "folio_admin_token";
const listeners = new Set<() => void>();

export type AdminSubmission = {
  id: string;
  learner_id: string;
  learner_name: string | null;
  exercise_name: string;
  is_completed: boolean;
  reviewed_at: string | null;
  submitted_at: string;
};

export type Overview = {
  email: string;
  learners: number;
  mentors: number;
  suspended: number;
  exercises: number;
  week: {
    new_people: number;
    active_learners: number;
    submissions: number;
    passed: number;
  };
  waiting: { reviews: number; requests: number };
  latest: AdminSubmission[];
};

export type Person = {
  id: string;
  name: string | null;
  email: string;
  role: "learner" | "mentor";
  total_xp: number;
  joined_at: string;
  suspended_at: string | null;
};

export type Billing = {
  playground_price: number | null; // null: free
  course_cut: number;
  paystack_ready: boolean;
  test_mode: boolean;
  subscribers: number;
  month: { playgrounds: number; courses: number; courses_folio: number };
  latest: {
    id: string;
    email: string;
    course: string | null;
    amount: number;
    folio_share: number;
    paid_at: string;
  }[];
};

export type PeopleFilter = "" | "learner" | "mentor" | "suspended";

export type PeoplePage = {
  people: (Person & { last_active_at: string | null })[];
  total: number;
  page: number;
  pages: number;
};

export type PersonDetail = Person & {
  bio: string | null;
  partners: {
    id: string;
    name: string | null;
    status: "active" | "pending";
    since: string;
  }[];
  exercises?: number; // mentors only
  submissions: { total: number; passed: number; reviewed: number };
  latest: AdminSubmission[];
};

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Whether an admin is signed in, or undefined until the browser has been asked. */
export const useAdminSignedIn = () =>
  useSyncExternalStore<boolean | undefined>(
    subscribe,
    () => readToken() !== null,
    () => undefined,
  );

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = readToken();
  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/admin${path}`,
      {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
    );
  } catch {
    throw new Error("Could not reach the server. Try again in a minute.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) setToken(null); // back to the sign-in form
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

const post = <T>(path: string, body: object) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) });

export const admin = {
  async signIn(email: string, password: string) {
    const data = await post<{ access_token: string }>("/login", {
      email,
      password,
    });
    setToken(data.access_token);
  },
  signOut: () => setToken(null),
  sendLink: (email: string) =>
    post<{ message: string }>("/password-link", { email }),
  setPassword: (token: string, password: string) =>
    post<{ message: string }>("/set-password", { token, password }),
  overview: () => request<Overview>("/overview"),
  people: (role: PeopleFilter, search: string, page: number) =>
    request<PeoplePage>(
      `/people?${new URLSearchParams({ role, search, page: String(page) })}`,
    ),
  person: (id: string) =>
    request<PersonDetail>(`/people/${encodeURIComponent(id)}`),
  billing: () => request<Billing>("/billing"),
  saveBilling: (playground_price: number | null, course_cut: number) =>
    request<Billing>("/billing", {
      method: "PUT",
      body: JSON.stringify({ playground_price, course_cut }),
    }),
  setSuspended: (id: string, suspended: boolean) =>
    request<PersonDetail>(`/people/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ suspended }),
    }),
};
