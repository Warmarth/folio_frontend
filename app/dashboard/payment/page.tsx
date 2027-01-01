"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loading, Notice, PageHeader } from "@/app/components/ui";
import { billing } from "@/lib/api/paid";

type Result = Awaited<ReturnType<typeof billing.check>>;

/** Where Paystack sends people back to. */
function Payment() {
  const reference = useSearchParams().get("reference");
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!reference) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    billing.check(reference).then(
      (found) => {
        if (!current) return;
        setError("");
        setResult(found);
        // A bank transfer can take a little while.
        if (found.status === "waiting" && tries < 20)
          timer = setTimeout(() => setTries(tries + 1), 4000);
      },
      (err: Error) => current && setError(err.message),
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [reference, tries]);

  if (!reference)
    return <Notice kind="error">This address has no payment in it.</Notice>;

  const back = result?.course_id
    ? { href: `/dashboard/courses/${result.course_id}`, label: "the course" }
    : { href: "/dashboard/playground", label: "the playground" };
  const again = (
    <button
      type="button"
      onClick={() => setTries(tries + 1)}
      className="btn btn-secondary"
    >
      Check again
    </button>
  );

  if (error)
    return (
      <div className="space-y-4">
        <Notice kind="error">{error}</Notice>
        {again}
      </div>
    );
  if (!result) return <Loading>Checking with Paystack...</Loading>;
  return (
    <div className="max-w-xl space-y-4">
      {result.status === "paid" && (
        <Notice kind="success">Your payment arrived. Thank you.</Notice>
      )}
      {result.status === "failed" && (
        <Notice kind="error">
          This payment didn&apos;t go through. If money left your account, wait
          a few minutes and check again before you pay a second time.
        </Notice>
      )}
      {result.status === "waiting" && (
        <p role="status">
          Paystack is still waiting for the money. You can leave this page:
          Folio opens it for you once the money arrives.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Link href={back.href} className="btn btn-primary">
          {result.status === "paid" ? "Open" : "Back to"} {back.label}
        </Link>
        {result.status !== "paid" && again}
      </div>
    </div>
  );
}

export default function PaymentPage() {
  return (
    <>
      <PageHeader title="Payment" />
      <Suspense fallback={<Loading />}>
        <Payment />
      </Suspense>
    </>
  );
}
