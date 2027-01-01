"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import AuthShell from "@/app/components/AuthShell";
import PasswordInput from "@/app/components/PasswordInput";
import { Notice } from "@/app/components/ui";
import { admin } from "@/lib/api/admin";

export default function SetAdminPasswordPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    // The emailed link carries its secret after the #.
    const token = window.location.hash.slice(1);
    if (!token) {
      setError("This link is not complete. Open it from the email again.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await admin.setPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Choose your admin password"
      intro="Use one that you don't use anywhere else."
    >
      {done ? (
        <div className="mt-8 space-y-5">
          <Notice kind="success">Your password is set.</Notice>
          <Link
            href="/admin"
            className="btn btn-primary min-h-12 w-full text-base"
          >
            Go to admin sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="password" className="label">
              New password
            </label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={12}
              autoComplete="new-password"
              aria-describedby="password-hint"
            />
            <p id="password-hint" className="hint">
              At least 12 characters.
            </p>
          </div>
          {error && <Notice kind="error">{error}</Notice>}
          <button
            type="submit"
            disabled={busy}
            className="btn btn-primary min-h-12 w-full text-base"
          >
            {busy ? "Saving..." : "Save password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
