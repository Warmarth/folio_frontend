"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import { Notice } from "../components/ui";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    // The emailed link carries its secret after the #.
    const token = window.location.hash.slice(1);
    if (!token) {
      setError("This link is not complete. Open it from the email again.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, password }),
        },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.message || "Could not change your password. Try again.");
        return;
      }
      setDone(true);
    } catch {
      setError("Could not connect to the server. Try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      intro="You'll use it the next time you sign in."
    >
      {done ? (
        <div className="mt-8 space-y-5">
          <Notice kind="success">Your password has been changed.</Notice>
          <Link
            href="/login"
            className="btn btn-primary min-h-12 w-full text-base"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="password" className="label">
                New password
              </label>
              <PasswordInput
                id="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                aria-describedby="password-hint"
              />
              <p id="password-hint" className="hint">
                At least 8 characters.
              </p>
            </div>

            {error && <Notice kind="error">{error}</Notice>}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary min-h-12 w-full text-base"
            >
              {loading ? "Saving..." : "Save password"}
            </button>
          </form>
          <p className="mt-6 text-muted">
            <Link href="/forgot-password" className="link">
              Ask for a new link
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
