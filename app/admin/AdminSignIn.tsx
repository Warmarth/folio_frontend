"use client";

import { FormEvent, useState } from "react";
import AuthShell from "@/app/components/AuthShell";
import PasswordInput from "@/app/components/PasswordInput";
import { Notice } from "@/app/components/ui";
import { admin } from "@/lib/api/admin";

export default function AdminSignIn() {
  const [needsLink, setNeedsLink] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (needsLink) setMessage((await admin.sendLink(email)).message);
      else await admin.signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title={needsLink ? "Set your password" : "Admin sign in"}
      intro={
        needsLink
          ? "We'll email a link to your admin address."
          : "For the people who look after Folio."
      }
    >
      <form onSubmit={submit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="username"
            className="input"
          />
        </div>
        {!needsLink && (
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
        )}
        {error && <Notice kind="error">{error}</Notice>}
        {message && <Notice kind="success">{message}</Notice>}
        <button
          type="submit"
          disabled={busy}
          className="btn btn-primary min-h-12 w-full text-base"
        >
          {needsLink
            ? busy
              ? "Sending..."
              : "Email me a link"
            : busy
              ? "Signing in..."
              : "Sign in"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setNeedsLink(!needsLink);
          setError("");
          setMessage("");
        }}
        className="link mt-6"
      >
        {needsLink ? "Back to sign in" : "First time here, or forgot it?"}
      </button>
    </AuthShell>
  );
}
