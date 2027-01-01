"use client";

import { FormEvent, useState } from "react";
import { Empty, Loading, Notice, PageHeader, Stats } from "@/app/components/ui";
import { admin, type Billing } from "@/lib/api/admin";
import { dateTime, naira } from "@/lib/format";
import { useAction } from "@/lib/useAction";
import { useLoad } from "@/lib/useLoad";

function Prices({
  billing,
  onSaved,
}: {
  billing: Billing;
  onSaved: (billing: Billing) => void;
}) {
  const [price, setPrice] = useState(String(billing.playground_price ?? ""));
  const [cut, setCut] = useState(String(billing.course_cut));
  const [saved, setSaved] = useState(false);
  const action = useAction();

  function save(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    action.run(async () => {
      onSaved(
        await admin.saveBilling(price ? Number(price) : null, Number(cut)),
      );
      setSaved(true);
    });
  }

  return (
    <form onSubmit={save} className="card max-w-2xl space-y-5 p-5">
      <div>
        <label htmlFor="price" className="label">
          Playgrounds, in naira for 30 days
        </label>
        <input
          id="price"
          type="number"
          min={100}
          max={1_000_000}
          step={1}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          className="input sm:max-w-48"
        />
        <p className="hint">
          Leave it empty to keep the playgrounds free. With a price, learners
          without a subscription are locked out at once. Mentors never pay, and
          exercises stay free.
        </p>
      </div>
      <div>
        <label htmlFor="cut" className="label">
          Folio&apos;s share of a course sale, in percent
        </label>
        <input
          id="cut"
          type="number"
          required
          min={5}
          max={50}
          step={1}
          value={cut}
          onChange={(event) => setCut(event.target.value)}
          className="input sm:max-w-48"
        />
        <p className="hint">
          The mentor gets the rest. Paystack&apos;s fee comes out of
          Folio&apos;s share. A change counts for new sales only.
        </p>
      </div>
      {action.error && <Notice kind="error">{action.error}</Notice>}
      {saved && <Notice kind="success">Saved.</Notice>}
      <button type="submit" disabled={action.busy} className="btn btn-primary">
        {action.busy ? "Saving..." : "Save"}
      </button>
    </form>
  );
}

export default function AdminPaymentsPage() {
  const { data, error, setData } = useLoad(admin.billing);

  return (
    <>
      <PageHeader title="Payments">
        What learners pay for, and what came in.
      </PageHeader>
      {error && <Notice kind="error">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && (
        <div className="space-y-10">
          {!data.paystack_ready && (
            <Notice kind="error">
              Paystack is not connected, so nobody can pay and the playgrounds
              are free. Add PAYSTACK_SECRET_KEY to the API.
            </Notice>
          )}
          {data.test_mode && (
            <p className="rounded-md bg-warn-soft px-4 py-3 text-sm font-medium text-warn">
              Paystack is in test mode. Payments here are not real money.
            </p>
          )}
          <section>
            <h2 className="mb-3 text-xl font-bold">Prices</h2>
            <Prices billing={data} onSaved={setData} />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-bold">The last 30 days</h2>
            <Stats
              items={[
                { label: "Subscribers now", value: data.subscribers },
                {
                  label: "From playgrounds",
                  value: naira(data.month.playgrounds),
                },
                { label: "Courses sold", value: naira(data.month.courses) },
                {
                  label: "Folio's share of courses",
                  value: naira(data.month.courses_folio),
                },
              ]}
            />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-bold">Latest payments</h2>
            {data.latest.length === 0 ? (
              <Empty>Nobody has paid for anything yet.</Empty>
            ) : (
              <ul className="card divide-y divide-line">
                {data.latest.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3"
                  >
                    <span className="mr-auto min-w-0 break-words">
                      {payment.course ?? "Playgrounds"}
                      <span className="block text-sm break-all text-muted">
                        {payment.email}, {dateTime(payment.paid_at)}
                      </span>
                    </span>
                    <span className="text-right font-semibold tabular-nums">
                      {naira(payment.amount)}
                      {payment.course && (
                        <span className="block text-sm font-normal text-muted">
                          Folio keeps {naira(payment.folio_share)}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
