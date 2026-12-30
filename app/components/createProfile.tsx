"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

type CreateEditComponentProps = {
  onClick: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;

  name: string;
  setName: (value: string) => void;

  bio: string;
  setBio: (value: string) => void;

  image: File | null;
  setImage: (file: File | null) => void;

  creating: boolean;
  error?: string;

  mode?: "create" | "edit";
};

export default function CreateEditComponent({
  onClick,
  onSubmit,
  name,
  setName,
  bio,
  setBio,
  image,
  setImage,
  creating,
  error,
  mode = "create",
}: CreateEditComponentProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const isEdit = mode === "edit";

  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClick();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClick]);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;

    setImage(file);

    if (file) {
      setImagePreview(URL.createObjectURL(file));
    } else {
      setImagePreview(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        className="relative m-auto w-full max-w-md rounded-lg bg-surface p-6 sm:p-7"
      >
        <button
          type="button"
          onClick={onClick}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-md p-2 text-muted hover:bg-paper hover:text-ink"
        >
          <X size={20} />
        </button>

        <h2 id="profile-title" className="text-2xl font-bold tracking-tight">
          {isEdit ? "Edit your profile" : "Create your profile"}
        </h2>
        <p className="mt-1 text-muted">
          Mentors and other learners can see this.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="profile-name" className="label">
              Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              className="input"
            />
          </div>

          <div>
            <label htmlFor="profile-bio" className="label">
              About you
            </label>
            <textarea
              id="profile-bio"
              placeholder="What are you learning or building?"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              className="input resize-y"
            />
          </div>

          <div>
            <span className="label">Photo</span>
            <label className="flex cursor-pointer items-center gap-4 rounded-md border border-dashed border-muted/50 p-4 hover:border-brand has-focus-visible:outline-3 has-focus-visible:outline-brand">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paper text-xl text-muted">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Your new photo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  "+"
                )}
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  {image ? "Change photo" : "Choose a photo"}
                </span>
                <span className="block text-sm text-muted">
                  PNG, JPG or WebP, up to 2 MB
                </span>
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={handleImageChange}
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-fail">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClick}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="btn btn-primary"
            >
              {creating
                ? isEdit
                  ? "Saving..."
                  : "Creating..."
                : isEdit
                  ? "Save changes"
                  : "Create profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
