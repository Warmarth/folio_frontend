"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AppWindow,
  Database,
  BarChart3,
  Bell,
  BookOpen,
  Code2,
  FileText,
  House,
  Plus,
  Settings,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import AppShell, { NavLink } from "@/app/components/AppShell";
import { Loading, Notice } from "@/app/components/ui";
import { cap, shortDate } from "@/lib/format";

interface UserInfo {
  name?: string;
  email?: string;
  image_url?: string;
  profile?: {
    name?: string;
    bio?: string;
    image_url?: string;
  };
}
interface learnerRequest {
  id: string;
  learner_id?: string;
  mentor_id?: string;
  status?: string;
  learner_name?: string;
  mentor_name?: string;
  requested_at?: string;
  reponded_at?: string;
  ended_at?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const LINKS: NavLink[] = [
  { href: "/mentor/dashboard", label: "Home", icon: House },
  { href: "/mentor/submissions", label: "Submissions", icon: FileText },
  { href: "/mentor/exercises", label: "Exercises", icon: BookOpen },
  { href: "/mentor/courses", label: "Courses", icon: Video },
  { href: "/mentor/learners", label: "Learners", icon: Users },
  { href: "/mentor/performance", label: "Performance", icon: BarChart3 },
  { href: "/mentor/playground", label: "Playground", icon: Code2 },
  { href: "/mentor/web", label: "Web playground", icon: AppWindow },
  { href: "/mentor/sql", label: "SQL playground", icon: Database },
  { href: "/mentor", label: "Profile", icon: UserRound },
  { href: "/mentor/settings", label: "Settings", icon: Settings },
];

export default function MentorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const [userInfo, setUserInfo] = useState<UserInfo>({});
  const [mentorshipRequests, setMentorshipRequests] = useState<
    learnerRequest[]
  >([]);
  const [mentorshipLoading, setMentorshipLoading] = useState(false);
  const [mentorshipError, setMentorshipError] = useState<string | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);

  async function getUserInfo() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/mentors_profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Failed to fetch mentor:", data);
        return;
      }

      setUserInfo(data);
    } catch (error) {
      console.error("Error fetching mentor:", error);
    }
  }

  async function getRelationshipStatuses() {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    setMentorshipLoading(true);
    setMentorshipError(null);

    try {
      const response = await fetch(`${API_URL}/api/mentor/mentee`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      // A mentor without a profile can't have requests yet.
      if (response.status === 404) {
        setMentorshipRequests([]);
        return;
      }

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(
          errText || `Request failed with status ${response.status}`,
        );
      }

      const data: learnerRequest[] = await response.json();
      setMentorshipRequests(data);
    } catch (error) {
      console.error("Error fetching mentorship requests:", error);
      setMentorshipError(
        error instanceof Error
          ? error.message
          : "Failed to load mentorship requests",
      );
    } finally {
      setMentorshipLoading(false);
    }
  }

  async function respondToRequest(
    learnerId: string,
    action: "accept" | "decline",
  ) {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    try {
      const response = await fetch(
        `${API_URL}/api/mentor/${learnerId}/${action}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || `Failed to ${action} request`);
      }

      void getRelationshipStatuses();
    } catch (error) {
      console.error(`Error trying to ${action} request:`, error);
    }
  }

  useEffect(() => {
    const loadMentorData = () => {
      void getUserInfo();
      void getRelationshipStatuses();
    };

    queueMicrotask(loadMentorData);
    // Load once, when the mentor side opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const waiting = mentorshipRequests.filter(
    (r) => r.status === "pending",
  ).length;

  const actions = (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowDropdown((prev) => !prev)}
          aria-expanded={showDropdown}
          className="btn btn-secondary"
        >
          <Bell size={18} />
          <span className="sr-only sm:not-sr-only">Requests</span>
          {waiting > 0 && (
            <span className="badge bg-marker text-ink">{waiting}</span>
          )}
        </button>

        {showDropdown && (
          <div className="card fixed inset-x-4 top-[4.5rem] shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80">
            <h2 className="border-b border-line p-4 font-bold">
              Mentorship requests
            </h2>
            <div className="max-h-96 overflow-y-auto">
              {mentorshipLoading && mentorshipRequests.length === 0 && (
                <div className="px-4">
                  <Loading />
                </div>
              )}
              {mentorshipError && (
                <div className="p-4">
                  <Notice kind="error">Could not load requests.</Notice>
                </div>
              )}
              {!mentorshipLoading &&
                !mentorshipError &&
                mentorshipRequests.length === 0 && (
                  <p className="p-4 text-muted">
                    No requests yet. Learners who ask for your help show up
                    here.
                  </p>
                )}
              <ul className="divide-y divide-line">
                {mentorshipRequests.map((req) => (
                  <li key={req.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {req.learner_name || "A learner"}
                        </p>
                        <p className="text-sm text-muted">
                          {shortDate(req.requested_at)}
                        </p>
                      </div>
                      {req.status && req.status !== "pending" && (
                        <span
                          className={`badge ${req.status === "active" ? "badge-pass" : "badge-plain"}`}
                        >
                          {cap(req.status)}
                        </span>
                      )}
                    </div>
                    {req.status === "pending" && req.learner_id && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            respondToRequest(req.learner_id!, "accept")
                          }
                          className="btn btn-primary"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            respondToRequest(req.learner_id!, "decline")
                          }
                          className="btn btn-secondary"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
      <Link
        href="/mentor/dashboard/create_exercise"
        className="btn btn-primary"
      >
        <Plus size={18} />
        <span className="sr-only sm:not-sr-only">New exercise</span>
      </Link>
    </>
  );

  return (
    <AppShell
      role="mentor"
      links={LINKS}
      user={{ email: userInfo.email, ...(userInfo.profile || {}) }}
      actions={actions}
    >
      {children}
    </AppShell>
  );
}
