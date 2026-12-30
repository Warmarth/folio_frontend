"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { mentors } from "@/lib/api/serverRequests";
import { MentorProfile } from "@/types/learners/mentorTypes";
import {
  Avatar,
  Empty,
  Loading,
  Notice,
  PageHeader,
} from "@/app/components/ui";

export default function MentorshipPage() {
  const [profiles, setProfiles] = useState<MentorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        const data = await mentors.getMentors();
        setProfiles(data.data || []);
      } catch (error) {
        console.error("Error fetching mentors:", error);
        setError("Could not load mentors. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, []);

  return (
    <>
      <PageHeader title="Find a mentor">
        Read what each mentor does, then send a request to the one that fits.
      </PageHeader>

      {loading && <Loading>Loading mentors...</Loading>}
      {error && <Notice kind="error">{error}</Notice>}
      {!loading && !error && profiles.length === 0 && (
        <Empty>No mentors have joined yet. Please check again soon.</Empty>
      )}

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {profiles.map((profile) => (
          <li key={profile.id}>
            <Link
              href={`/dashboard/mentorship/${profile.id}`}
              className="card flex h-full items-start gap-4 p-5 transition-colors hover:border-brand"
            >
              <Avatar
                name={profile.name}
                src={profile.image_url}
                className="h-14 w-14 text-xl"
              />
              <span className="min-w-0">
                <span className="block text-lg font-semibold">
                  {profile.name || "Unnamed mentor"}
                </span>
                {profile.expertise && (
                  <span className="block font-medium text-brand">
                    {profile.expertise}
                  </span>
                )}
                <span className="mt-2 line-clamp-3 block text-muted">
                  {profile.bio || "No bio yet"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
