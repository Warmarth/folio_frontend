"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import { Notice } from "../components/ui";

const ROLES = [
  {
    value: "learner",
    label: "Learner",
    detail: "Solve exercises and get feedback",
  },
  {
    value: "mentor",
    label: "Mentor",
    detail: "Set exercises and review work",
  },
];

function RegisterForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(
    useSearchParams().get("role") === "mentor" ? "mentor" : "learner",
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Could not create account.");
        return;
      }

      setSuccess(data.message || "Account created successfully.");

      setTimeout(() => {
        router.push("/login");
      }, 1000);
    } catch (error) {
      console.error("Registration error:", error);

      setError(
        "Could not connect to the server. Please try again in a minute.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <AuthShell
      title="Create your account"
      intro="Learn with a mentor, or be one."
    >
      <form onSubmit={handleRegister} className="mt-8 space-y-5">
        <fieldset>
          <legend className="label">I&apos;m joining as a</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ROLES.map(({ value, label, detail }) => (
              <label
                key={value}
                className="cursor-pointer rounded-md border border-line p-4 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-brand"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="accent-brand"
                  />
                  {label}
                </span>
                <span className="mt-1 block text-sm text-muted">{detail}</span>
              </label>
            ))}
          </div>
        </fieldset>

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

        <div>
          <label htmlFor="password" className="label">
            Password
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
        {success && <Notice kind="success">{success}</Notice>}

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary min-h-12 w-full text-base"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-muted">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
