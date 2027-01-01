"use client";

import { useState } from "react";
import Link from "next/link";
import InstallButton from "./components/InstallButton";
import { Logo } from "./components/ui";

const REVIEWS = [
  {
    exercise: "Average score",
    code: ["def average(scores):", "    return sum(scores) / len(scores)"],
    marked: 1,
    comment:
      "What happens when the list is empty? Handle that case, then submit again.",
  },
  {
    exercise: "Save a password",
    code: [
      "def save_user(email, password):",
      "    db.add(User(email, password))",
      "    db.commit()",
    ],
    marked: 1,
    comment:
      "This stores the password as plain text. Hash it with bcrypt before saving.",
  },
  {
    exercise: "List exercises",
    code: [
      '@app.route("/exercises")',
      "def list_exercises():",
      "    return db.query(Exercise).all()",
    ],
    marked: 2,
    comment:
      "This sends every field, even private ones. Pick the fields you want to return.",
  },
];

const SIDES = [
  {
    role: "learner",
    title: "For learners",
    panel: "bg-learner",
    points: [
      "Solve exercises in Go, Python, JavaScript or TypeScript, right in the browser.",
      "See which tests pass, and get AI feedback on your answer.",
      "Read your mentor's review, then ask questions by chat or call.",
      "Earn XP and see your progress at every level.",
    ],
    action: "Join as a learner",
  },
  {
    role: "mentor",
    title: "For mentors",
    panel: "bg-mentor",
    points: [
      "Write exercises with starter code and hidden tests.",
      "Choose which learners join your group.",
      "Read each learner's code and leave a review.",
      "See who is stuck, and which exercises are too hard.",
    ],
    action: "Join as a mentor",
  },
];

const STEPS = [
  {
    title: "Choose a mentor",
    detail: "Send a request. Their exercises open when they accept.",
  },
  {
    title: "Solve an exercise",
    detail: "Run your code as often as you like before you submit.",
  },
  {
    title: "Get it reviewed",
    detail: "Tests check it first, then your mentor reads it.",
  },
  {
    title: "Fix it and move on",
    detail: "Try again until it passes, and collect the XP.",
  },
];

/** The heart of Folio: someone's code with a mentor's mark on it. */
function ReviewSheet() {
  const [index, setIndex] = useState(0);
  const review = REVIEWS[index];

  return (
    <div>
      <div
        className="flex gap-1 overflow-x-auto"
        role="group"
        aria-label="Example reviews"
      >
        {REVIEWS.map(({ exercise }, i) => (
          <button
            key={exercise}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={`min-h-11 shrink-0 rounded-t-md px-4 text-sm font-semibold focus-visible:outline-marker ${
              i === index
                ? "bg-code text-white"
                : "text-white/75 hover:text-white"
            }`}
          >
            {exercise}
          </button>
        ))}
      </div>
      <div className="min-h-44 overflow-x-auto rounded-b-md rounded-tr-md bg-code px-5 py-6 font-mono text-[15px] leading-8 text-white/80">
        {review.code.map((line, i) => (
          <div key={line} className="flex whitespace-pre">
            <span className="w-8 shrink-0 text-white/40">{i + 1}</span>
            {i === review.marked ? (
              <mark className="bg-marker px-1 text-ink">{line}</mark>
            ) : (
              <span className="px-1">{line}</span>
            )}
          </div>
        ))}
      </div>
      <div className="relative ml-6 mt-5 rounded-md bg-marker p-5 text-ink sm:ml-16">
        <span
          aria-hidden="true"
          className="absolute -top-2.5 left-8 h-5 w-5 rotate-45 bg-marker"
        />
        <p className="text-sm font-semibold">Your mentor</p>
        <p className="mt-1 min-h-12 text-lg leading-snug">{review.comment}</p>
      </div>
      <p className="mt-3 text-right text-sm text-white/60">Example review</p>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <div className="bg-learner text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link href="/" className="focus-visible:outline-marker">
            <Logo onDark />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
            <a
              href="#sides"
              className="btn hidden text-white/85 hover:text-white md:inline-flex"
            >
              Learners and mentors
            </a>
            <a
              href="#how-it-works"
              className="btn hidden text-white/85 hover:text-white md:inline-flex"
            >
              How it works
            </a>
            <Link href="/login" className="btn text-white/85 hover:text-white">
              Sign in
            </Link>
            <Link
              href="/register"
              className="btn bg-white text-ink hover:bg-white/90"
            >
              Get started
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-x-16 gap-y-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pb-28 lg:pt-20">
          <div>
            <h1 className="max-w-[12ch] text-5xl font-bold leading-[1.02] tracking-tight text-balance sm:text-6xl">
              Find the edge of what you actually know.
            </h1>
            <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-white/80">
              Folio pairs new developers with mentors. Solve coding exercises,
              submit your work, and find out exactly what to fix.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="btn min-h-12 bg-marker px-6 text-base text-ink hover:bg-marker/90 focus-visible:outline-white"
              >
                Start learning
              </Link>
              <Link
                href="/register?role=mentor"
                className="btn min-h-12 border-white/40 px-6 text-base text-white hover:border-white focus-visible:outline-marker"
              >
                Become a mentor
              </Link>
            </div>
            <InstallButton className="mt-5 font-semibold text-white/85 underline underline-offset-4 hover:text-white focus-visible:outline-marker" />
          </div>
          <ReviewSheet />
        </section>
      </div>

      <main>
        <section
          id="sides"
          className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 sm:px-8 lg:py-28"
        >
          <h2 className="max-w-[20ch] text-4xl font-bold leading-tight tracking-tight">
            Two sides, working on the same code
          </h2>
          <div className="mt-10 grid grid-cols-1 overflow-hidden rounded-lg md:grid-cols-2">
            {SIDES.map(({ role, title, panel, points, action }) => (
              <div
                key={role}
                className={`flex flex-col p-7 text-white sm:p-10 ${panel}`}
              >
                <h3 className="text-2xl font-bold">{title}</h3>
                <ul className="mb-10 mt-6 space-y-4 text-lg leading-snug text-white/85">
                  {points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <Link
                  href={`/register?role=${role}`}
                  className="btn mt-auto self-start bg-white text-ink hover:bg-white/90 focus-visible:outline-marker"
                >
                  {action}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-6 bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <h2 className="text-4xl font-bold tracking-tight">How it works</h2>
            <ol className="mt-10 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ title, detail }, i) => (
                <li key={title} className="border-t-2 border-ink pt-4">
                  <span className="text-2xl font-bold text-brand">{i + 1}</span>
                  <h3 className="mt-3 text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-muted">{detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-marker">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-14 sm:px-8">
            <p className="max-w-[24ch] text-3xl font-bold leading-tight tracking-tight">
              Stop guessing what you know. Find out.
            </p>
            <Link
              href="/register"
              className="btn min-h-12 bg-ink px-6 text-base text-white hover:bg-ink/85 focus-visible:outline-ink"
            >
              Create your account
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-muted sm:px-8">
        <Logo />
        <span className="flex gap-6">
          <Link href="/login" className="hover:text-ink">
            Sign in
          </Link>
          <Link href="/register" className="hover:text-ink">
            Create account
          </Link>
        </span>
      </footer>
    </>
  );
}
