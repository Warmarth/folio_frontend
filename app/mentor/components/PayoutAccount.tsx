"use client";

import { FormEvent, useState } from "react";
import { Loading, Notice } from "@/app/components/ui";
import { mentorCourses, type MentorCourses, type Payout } from "@/lib/api/paid";
import { useAction } from "@/lib/useAction";
import { useLoad } from "@/lib/useLoad";

function AccountForm({ onSaved }: { onSaved: (data: MentorCourses) => void }) {
  const { data, error } = useLoad(mentorCourses.banks);
  const [bank, setBank] = useState("");
  const [number, setNumber] = useState("");
  const [name, setName] = useState(""); // whose account it is, once found
  const action = useAction();
  const account = { bank_code: bank, account_number: number };

  function submit(event: FormEvent) {
    event.preventDefault();
    action.run(async () => {
      if (name) onSaved(await mentorCourses.savePayout(account));
      else setName((await mentorCourses.accountName(account)).account_name);
    });
  }

  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading>Loading banks...</Loading>;
  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="bank" className="label">
            Bank
          </label>
          <select
            id="bank"
            required
            value={bank}
            onChange={(event) => {
              setBank(event.target.value);
              setName("");
            }}
            className="input"
          >
            <option value="">Choose your bank</option>
            {data.banks.map(({ code, name: label }) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="number" className="label">
            Account number
          </label>
          <input
            id="number"
            required
            inputMode="numeric"
            pattern="[0-9]{10}"
            title="10 digits"
            maxLength={10}
            value={number}
            onChange={(event) => {
              setNumber(event.target.value.trim());
              setName("");
            }}
            className="input"
          />
        </div>
      </div>
      {name && (
        <p role="status">
          This account belongs to <strong>{name}</strong>. Is that you?
        </p>
      )}
      {action.error && <Notice kind="error">{action.error}</Notice>}
      <button type="submit" disabled={action.busy} className="btn btn-primary">
        {action.busy
          ? "One moment..."
          : name
            ? "Yes, pay me here"
            : "Find account name"}
      </button>
    </form>
  );
}

/** Where the mentor's share of each sale goes. */
export default function PayoutAccount({
  payout,
  ready,
  onSaved,
}: {
  payout: Payout | null;
  ready: boolean;
  onSaved: (data: MentorCourses) => void;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold">Where you are paid</h2>
          <p className="mt-1 text-muted">
            {payout
              ? `${payout.account_name}, ${payout.bank_name}, ending in ${payout.last_digits}`
              : ready
                ? "Add a bank account before you sell a course. Paystack sends your share there."
                : "Folio can't take payments yet, so only free courses can be published."}
          </p>
        </div>
        {ready && (
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="btn btn-secondary"
          >
            {editing ? "Cancel" : payout ? "Change" : "Add account"}
          </button>
        )}
      </div>
      {editing && (
        <AccountForm
          onSaved={(data) => {
            setEditing(false);
            onSaved(data);
          }}
        />
      )}
    </section>
  );
}
