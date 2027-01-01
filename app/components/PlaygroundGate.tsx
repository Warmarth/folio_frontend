"use client";

import { billing } from "@/lib/api/paid";
import { naira, shortDate } from "@/lib/format";
import { useAction } from "@/lib/useAction";
import { useLoad } from "@/lib/useLoad";
import { Loading, Notice } from "./ui";

/** Shows a playground, or how to subscribe when it needs that. The API checks this again. */
export default function PlaygroundGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, error } = useLoad(billing.playground);
  const pay = useAction();

  if (!data && !error) return <Loading />;
  if (!data || data.price === null) return children;

  const button = (label: string, style: string) => (
    <button
      type="button"
      disabled={pay.busy}
      onClick={() => pay.run(billing.payPlayground)}
      className={`btn ${style}`}
    >
      {pay.busy ? "Opening Paystack..." : label}
    </button>
  );
  const problem = pay.error && <Notice kind="error">{pay.error}</Notice>;

  if (data.locked)
    return (
      <section className="card max-w-xl space-y-4 p-6">
        <h2 className="text-xl font-bold">Subscribe to use the playgrounds</h2>
        <p className="text-3xl font-bold tracking-tight">
          {naira(data.price)}{" "}
          <span className="text-base font-normal text-muted">
            for {data.days} days
          </span>
        </p>
        <p className="text-muted">
          You get the code, web and SQL playgrounds. Exercises stay free. It
          doesn&apos;t renew by itself, so you are never charged without asking.
        </p>
        {problem}
        {button("Pay with Paystack", "btn-primary")}
      </section>
    );

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-sm text-muted">
        Your subscription lasts until {shortDate(data.until)}.
        {button(`Add ${data.days} days for ${naira(data.price)}`, "btn-quiet")}
      </div>
      {problem}
      {children}
    </>
  );
}
