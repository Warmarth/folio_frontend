"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppWindow,
  BookOpen,
  Code2,
  Database,
  House,
  MessageSquareCode,
  Settings,
  TrendingUp,
  Video,
  UserRound,
  Users,
} from "lucide-react";
import AppShell, { NavLink } from "@/app/components/AppShell";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const LINKS: NavLink[] = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/dashboard/exercises", label: "Exercises", icon: BookOpen },
  { href: "/dashboard/courses", label: "Courses", icon: Video },
  { href: "/dashboard/playground", label: "Playground", icon: Code2 },
  { href: "/dashboard/web", label: "Web playground", icon: AppWindow },
  { href: "/dashboard/sql", label: "SQL playground", icon: Database },
  {
    href: "/dashboard/code-review",
    label: "Code review",
    icon: MessageSquareCode,
  },
  { href: "/dashboard/mentorship", label: "Mentorship", icon: Users },
  { href: "/dashboard/progress", label: "Progress", icon: TrendingUp },
  { href: "/me", label: "Profile", icon: UserRound },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export default function LearnersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<{
    name?: string;
    email?: string;
    image_url?: string;
  }>({});

  const router = useRouter();

  useEffect(() => {
    async function loadUser() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load profile");
        }
        setUser({ email: data.email, ...(data.profile || {}) });
      } catch (error) {
        console.error("Dashboard profile error:", error);
      }
    }
    loadUser();
  }, [router]);

  return (
    <AppShell role="learner" links={LINKS} user={user}>
      {children}
    </AppShell>
  );
}
