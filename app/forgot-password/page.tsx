"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import AuthShell from "../components/AuthShell";
import { Notice } from "../components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        },
      );
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.message || "Could not send the link. Try again.");
        return;
      }
      setSent(true);
    } catch {
      setError("Could not connect to the server. Try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      intro="Enter your email and we'll send you a link to choose a new one."
    >
      {sent ? (
        <div className="mt-8">
          <Notice kind="success">
            If {email.trim()} has an account, a link is on its way. It works for
            one hour. Check your spam folder too.
          </Notice>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
              className="input"
            />
          </div>

          {error && <Notice kind="error">{error}</Notice>}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary min-h-12 w-full text-base"
          >
            {loading ? "Sending..." : "Send link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-muted">
        <Link href="/login" className="link">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
