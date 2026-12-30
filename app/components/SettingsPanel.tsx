"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { logout, me } from "@/lib/api/serverRequests";
import { PageHeader } from "./ui";

/** Account settings, the same for learners and mentors. */
export default function SettingsPanel({
  profileHref,
}: {
  profileHref: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");

  useEffect(() => {
    let cancelled = false;
    me.getMe()
      .then((res) => {
        if (!cancelled) setEmail(res.email ?? "");
      })
      .catch((err) => console.error("Settings error:", err));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <PageHeader title="Settings" />
      <div className="card max-w-2xl divide-y divide-line">
        <div className="p-5">
          <h2 className="font-semibold">Email</h2>
          <p className="mt-1 text-muted">{email || "Loading..."}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-semibold">Profile</h2>
            <p className="mt-1 text-muted">Your name, photo and bio.</p>
          </div>
          <Link href={profileHref} className="btn btn-secondary">
            Edit profile
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-semibold">Sign out</h2>
            <p className="mt-1 text-muted">Sign out of Folio on this device.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="btn btn-secondary"
          >
            Sign out
          </button>
        </div>
      </div>
    </>
  );
}
