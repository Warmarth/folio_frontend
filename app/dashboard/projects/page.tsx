import Link from "next/link";
import { Empty, PageHeader } from "@/app/components/ui";

export default function Project() {
  return (
    <>
      <PageHeader title="Projects" />
      <Empty
        action={
          <Link href="/dashboard/exercises" className="btn btn-primary">
            See exercises
          </Link>
        }
      >
        Projects aren&apos;t ready yet. You can work on exercises for now.
      </Empty>
    </>
  );
}
