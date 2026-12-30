"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Profile } from "@/types/learners/users";
import { users } from "@/lib/api/serverRequests";
import { Avatar, BackLink, Empty, Loading } from "@/app/components/ui";

export default function UserProfilePage() {
  const params = useParams();
  const id = params.id as string;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await users.getUser(id);
        const userProfile =
          (response as { data?: Profile | null } | undefined)?.data ?? null;
        setProfile(userProfile);
      } catch (error) {
        console.error("Profile error:", error);
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      loadProfile();
    }
  }, [id]);

  if (loading) return <Loading>Loading profile...</Loading>;

  return (
    <>
      <BackLink href="/dashboard">Home</BackLink>
      {profile ? (
        <article className="card max-w-2xl p-6 sm:p-8">
          <header className="flex flex-wrap items-center gap-5">
            <Avatar
              name={profile.name}
              src={profile.image_url}
              className="h-20 w-20 text-3xl"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {profile.name || "Unnamed"}
              </h1>
              <p className="text-muted">{profile.total_xp ?? 0} XP earned</p>
            </div>
          </header>
          <p className="mt-6 max-w-[65ch] whitespace-pre-wrap leading-relaxed">
            {profile.bio || "No bio yet."}
          </p>
        </article>
      ) : (
        <Empty>This profile doesn&apos;t exist.</Empty>
      )}
    </>
  );
}
