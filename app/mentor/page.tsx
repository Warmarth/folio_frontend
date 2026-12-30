"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Loading, Notice, PageHeader } from "@/app/components/ui";
import { me } from "@/lib/api/serverRequests";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function MentorProfilePage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [expertise, setExpertise] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [exists, setExists] = useState(false);
  const [ready, setReady] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fill the form with the saved profile, if there is one.
  useEffect(() => {
    let cancelled = false;
    me.getMe()
      .then((res) => {
        if (cancelled) return;
        setEmail(res.email ?? "");
        if (res.profile) {
          setExists(true);
          setName(res.profile.name ?? "");
          setBio(res.profile.bio ?? "");
          setExpertise(res.profile.expertise ?? "");
          setPreview(res.profile.image_url ?? null);
        }
      })
      .catch(() => {
        if (!cancelled)
          setError("Could not load your profile. Please refresh the page.");
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = localStorage.getItem("access_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!bio.trim()) {
      setError("Please enter a bio.");
      return;
    }
    setLoading(true);

    try {
      let imageUrl: string | undefined;

      if (image) {
        const imageFormData = new FormData();
        imageFormData.append("image", image);

        const uploadResponse = await fetch(`${API_URL}/api/upload_image`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: imageFormData,
        });

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(uploadData.error || "Failed to upload image");
        }

        imageUrl = uploadData.image_url;
      }

      const path = exists ? "edit_profile" : "mentors_create_profile";
      const response = await fetch(`${API_URL}/api/${path}`, {
        method: exists ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          bio: bio.trim(),
          expertise: expertise.trim(),
          ...(imageUrl && { image_url: imageUrl }),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || data.message || "Could not save your profile.");
        return;
      }

      setSuccess("Profile saved.");
      if (!exists) {
        setTimeout(() => {
          router.push("/mentor/dashboard");
        }, 1000);
      }
    } catch (error) {
      console.error("Mentor registration error:", error);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) return <Loading>Loading your profile...</Loading>;

  return (
    <>
      <PageHeader title={exists ? "Profile" : "Create your mentor profile"}>
        This is what learners read before they ask for your help.
      </PageHeader>

      <form
        onSubmit={handleSubmit}
        className="card max-w-3xl space-y-6 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-5">
          <Avatar
            name={name || email}
            src={preview}
            className="h-20 w-20 text-3xl"
          />
          <div>
            <label htmlFor="photo" className="label">
              Photo
            </label>
            <input
              id="photo"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setImage(file);
                if (file) setPreview(URL.createObjectURL(file));
              }}
              className="max-w-full text-sm text-muted file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-md file:border file:border-solid file:border-line file:bg-surface file:px-4 file:font-semibold file:text-ink hover:file:border-muted"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="label">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="input"
            />
          </div>
          <div>
            <span className="label">Email</span>
            <p className="py-2.5 break-all text-muted">{email}</p>
          </div>
        </div>

        <div>
          <label htmlFor="expertise" className="label">
            What you can help with
          </label>
          <input
            id="expertise"
            type="text"
            value={expertise}
            onChange={(e) => setExpertise(e.target.value)}
            placeholder="Go, Python, backend development"
            maxLength={500}
            className="input"
          />
          <p className="hint">Learners see this first, so be specific.</p>
        </div>

        <div>
          <label htmlFor="bio" className="label">
            About you
          </label>
          <textarea
            id="bio"
            required
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Your experience, and how you like to teach"
            rows={5}
            maxLength={500}
            className="input resize-y"
          />
          <p className="hint">{bio.length} of 500 characters</p>
        </div>

        {error && <Notice kind="error">{error}</Notice>}
        {success && <Notice kind="success">{success}</Notice>}

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="btn btn-primary"
        >
          {loading ? "Saving..." : exists ? "Save changes" : "Create profile"}
        </button>
      </form>
    </>
  );
}
