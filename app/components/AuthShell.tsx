import Link from "next/link";
import { Logo } from "./ui";

/** The page around the sign-in and create-account forms. */
export default function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-screen grid-cols-1 grid-rows-[auto_1fr] bg-surface lg:grid-cols-2 lg:grid-rows-1">
      <section className="flex flex-col justify-between gap-10 bg-learner px-6 py-6 text-white sm:px-12 lg:py-12">
        <Link href="/" className="focus-visible:outline-marker">
          <Logo onDark />
        </Link>
        <div className="hidden lg:block">
          <p className="max-w-[16ch] text-5xl font-bold leading-[1.05] tracking-tight">
            Write it. Submit it. See what a mentor marks.
          </p>
          <pre className="mt-10 max-w-md overflow-hidden rounded-md bg-code p-5 font-mono text-sm leading-7 text-white/75">
            {"def average(scores):\n"}
            <mark className="bg-marker px-1 text-ink">
              {"    return sum(scores) / len(scores)"}
            </mark>
          </pre>
          <p className="mt-4 max-w-md text-white/80">
            &ldquo;What happens when the list is empty?&rdquo;
          </p>
        </div>
        <p className="hidden text-sm text-white/60 lg:block">
          Folio is for learners and mentors.
        </p>
      </section>

      <section className="flex items-start justify-center px-6 py-10 sm:px-12 lg:items-center">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{intro}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
