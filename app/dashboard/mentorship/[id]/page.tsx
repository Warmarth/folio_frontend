"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { MentorProfile, Relationship } from "@/types/learners/mentorTypes";
import { mentors } from "@/lib/api/serverRequests";
import { Avatar, BackLink, Empty, Loading, Notice } from "@/app/components/ui";

export default function MentorshipDetailsPage() {
  const params = useParams();
  const mentor_id = params.id as string;

  const [mentor, setMentor] = useState<MentorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<Relationship | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const getRelationshipStatuses = useCallback(async () => {
    try {
      const mentor_user_id = sessionStorage.getItem("mentor_user_id");
      if (!mentor_user_id) {
        return;
      }
      const data = await mentors.getMentorStatus(mentor_user_id);
      setStatus(data ?? {});
    } catch (error) {
      console.error("Error fetching relationship status:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!mentor_id) return;

    const fetch_mentor = async () => {
      try {
        const data = await mentors.getMentor(mentor_id);
        if (data.data.user_id) {
          sessionStorage.setItem("mentor_user_id", data.data.user_id);
        }
        setMentor(data?.data ?? {});
      } catch (error) {
        console.error("Error fetching mentor:", error);
        setLoading(false);
      }
    };
    fetch_mentor();
  }, [mentor_id]);

  useEffect(() => {
    const mentorUserId = mentor?.user_id;
    if (!mentorUserId) return;

    const timer = setTimeout(() => {
      void getRelationshipStatuses();
    }, 100);

    return () => clearTimeout(timer);
  }, [mentor?.user_id, getRelationshipStatuses]);

  async function StartMentorship() {
    const mentorUserId = mentor?.user_id;
    if (!mentorUserId) return;

    setSending(true);
    setError("");
    try {
      await mentors.postMentorRequest(mentorUserId);

      await getRelationshipStatuses();
    } catch (error) {
      console.error("Error requesting mentorship:", error);
      setError("Could not send your request. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const back = <BackLink href="/dashboard/mentorship">All mentors</BackLink>;

  if (loading) return <Loading>Loading mentor...</Loading>;

  if (!mentor?.name) {
    return (
      <>
        {back}
        <Empty>This mentor doesn&apos;t exist, or has left Folio.</Empty>
      </>
    );
  }

  return (
    <>
      {back}
      <article className="card max-w-3xl p-6 sm:p-8">
        <header className="flex flex-wrap items-center gap-5">
          <Avatar
            name={mentor.name}
            src={mentor.image_url}
            className="h-24 w-24 text-4xl"
          />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{mentor.name}</h1>
            {mentor.expertise && (
              <p className="mt-1 text-lg font-medium text-brand">
                {mentor.expertise}
              </p>
            )}
            {mentor.email && (
              <p className="mt-1 break-all text-muted">{mentor.email}</p>
            )}
          </div>
        </header>

        {mentor.bio && (
          <p className="mt-6 max-w-[65ch] whitespace-pre-wrap text-lg leading-relaxed">
            {mentor.bio}
          </p>
        )}

        <div className="mt-8 border-t border-line pt-6">
          {error && (
            <div className="mb-4">
              <Notice kind="error">{error}</Notice>
            </div>
          )}
          {status?.status === "active" ? (
            <p className="font-medium text-pass">
              {mentor.name} is your mentor. Their exercises are open to you.
            </p>
          ) : status?.status === "pending" ? (
            <p className="font-medium text-warn">
              Request sent. You&apos;ll get their exercises once they accept.
            </p>
          ) : (
            <>
              {status?.status === "declined" && (
                <p className="mb-4 text-muted">
                  Your last request was declined. You can ask again.
                </p>
              )}
              <button
                type="button"
                onClick={StartMentorship}
                disabled={sending}
                className="btn btn-primary"
              >
                {sending ? "Sending..." : "Request mentorship"}
              </button>
            </>
          )}
        </div>
      </article>
    </>
  );
}
