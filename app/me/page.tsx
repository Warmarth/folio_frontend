"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CreateEditComponent from "../components/createProfile";
import {
  Avatar,
  Empty,
  Loading,
  Notice,
  PageHeader,
  TestsBadge,
} from "../components/ui";
import { progress } from "@/lib/api/serverRequests";
import { ProgressData } from "@/types/learners/progress";
import { dateTime, shortDate } from "@/lib/format";

type UserProfile = {
  name?: string;
  email?: string;
  bio?: string;
  image_url?: string;
  created_at?: string;
};

type ProfileMode = "create" | "edit";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [work, setWork] = useState<ProgressData | null>(null);
  const [form, setForm] = useState<ProfileMode | null>(null);
  const [formError, setFormError] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.push("/login");
      return;
    }

    loadProfile(token);
    progress
      .getMine()
      .then((res) => setWork(res.data))
      .catch((error) => console.error("Progress error:", error));
  }, [router]);

  async function loadProfile(token: string) {
    try {
      const response = await fetch(`${API_URL}/api/profile`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load profile");
      }

      setUser({ email: data.email, ...(data.profile || {}) });
    } catch (error) {
      console.error("Profile error:", error);
    } finally {
      setLoading(false);
    }
  }

  function openForm(mode: ProfileMode) {
    setName(user?.name ?? "");
    setBio(user?.bio ?? "");
    setImage(null);
    setFormError("");
    setForm(mode);
  }

  async function saveProfile(
    e: React.FormEvent<HTMLFormElement>,
    mode: ProfileMode,
  ) {
    e.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token) return;

    try {
      setSaving(true);
      setFormError("");

      let imageUrl = "";

      // Upload new image if selected
      if (image) {
        const formData = new FormData();
        formData.append("image", image);

        const uploadResponse = await fetch(`${API_URL}/api/upload_image`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(uploadData.error || "Failed to upload image");
        }

        imageUrl = uploadData.image_url;
      }
      // CREATE
      if (mode === "create") {
        const response = await fetch(`${API_URL}/api/create_profile`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            bio,
            image_url: imageUrl,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to create profile");
        }
      }

      // EDIT
      if (mode === "edit") {
        const response = await fetch(`${API_URL}/api/edit_profile`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name,
            bio,
            ...(imageUrl && { image_url: imageUrl }),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to edit profile");
        }
      }

      setForm(null);

      await loadProfile(token);
    } catch (error) {
      console.error("Profile error:", error);
      setFormError(
        error instanceof Error ? error.message : "Could not save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading>Loading your profile...</Loading>;

  if (!user) {
    return (
      <Notice kind="error">
        Could not load your profile. Please refresh the page.
      </Notice>
    );
  }

  return (
    <>
      <PageHeader title="Profile" />

      {form && (
        <CreateEditComponent
          onClick={() => setForm(null)}
          onSubmit={(e) => saveProfile(e, form)}
          name={name}
          setName={setName}
          bio={bio}
          setBio={setBio}
          image={image}
          setImage={setImage}
          creating={saving}
          error={formError}
          mode={form}
        />
      )}

      <section className="card flex flex-wrap items-start gap-6 p-6 sm:p-8">
        <Avatar
          name={user.name || user.email}
          src={user.image_url}
          className="h-20 w-20 text-3xl"
        />
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-2xl font-bold tracking-tight">
            {user.name || "Add your name"}
          </h2>
          <p className="break-words text-muted">{user.email}</p>
          <p className="mt-4 max-w-[65ch] whitespace-pre-wrap">
            {user.bio || "No bio yet. Add a line about what you're learning."}
          </p>
          {user.created_at && (
            <p className="mt-4 text-sm text-muted">
              Joined {shortDate(user.created_at)}
            </p>
          )}
        </div>
        {user.name ? (
          <button
            type="button"
            onClick={() => openForm("edit")}
            className="btn btn-secondary"
          >
            Edit profile
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openForm("create")}
            className="btn btn-primary"
          >
            Create profile
          </button>
        )}
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold">Recent work</h2>
          {work && (
            <Link href="/dashboard/progress" className="link text-sm">
              {work.total_xp} XP, see progress
            </Link>
          )}
        </div>
        {work && work.recent.length === 0 && (
          <Empty
            action={
              <Link href="/dashboard/exercises" className="btn btn-primary">
                See exercises
              </Link>
            }
          >
            Nothing yet. Exercises you submit show up here.
          </Empty>
        )}
        {work && work.recent.length > 0 && (
          <ul className="card divide-y divide-line">
            {work.recent.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 p-4"
              >
                <span>
                  <span className="block font-semibold">{s.exercise_name}</span>
                  <span className="text-sm text-muted">
                    {dateTime(s.submitted_at)}
                  </span>
                </span>
                <TestsBadge
                  passed={s.passed_tests}
                  total={s.total_tests}
                  done={s.is_completed}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
