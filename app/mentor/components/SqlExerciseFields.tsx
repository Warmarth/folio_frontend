"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { SqlGrid, SqlTableList } from "@/app/components/SqlTables";
import { Loading, Notice } from "@/app/components/ui";
import {
  sqlRequest,
  type NamedTable,
  type SqlFields,
  type SqlTable,
} from "@/lib/sql";

const SqlEditor = dynamic(() => import("@/app/components/SqlEditor"), {
  ssr: false,
  loading: () => <Loading />,
});

type Check = {
  is_hidden: boolean;
  result: SqlTable | null;
  tables: NamedTable[];
};

/** What a mentor writes for an SQL exercise. Folio works out the right rows from their answer. */
export default function SqlExerciseFields({
  value,
  onChange,
}: {
  value: SqlFields;
  onChange: (value: SqlFields) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checks, setChecks] = useState<Check[] | null>(null);
  const hasHidden = value.hidden_tables !== "";

  function change(part: Partial<SqlFields>) {
    setChecks(null);
    onChange({ ...value, ...part });
  }

  async function tryIt() {
    setBusy(true);
    setError("");
    setChecks(null);
    try {
      const { data } = await sqlRequest<{ data: Check[] }>(
        "/api/exercises/try_tests",
        { test_mode: "sql", ...value },
      );
      setChecks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">Tables</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Learners see these tables and their rows next to the task. Change the
          example to your own.
        </p>
        <SqlEditor
          label="Tables and rows"
          value={value.tables}
          onChange={(tables) => change({ tables })}
          className="h-72"
        />
      </div>

      <div>
        <h2 className="text-lg font-bold">Correct answer</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Learners never see this. Folio runs it to find out which rows are
          right, and any query that gives the same rows passes. With ORDER BY,
          the order counts too.
        </p>
        <SqlEditor
          label="Your answer"
          value={value.solution}
          onChange={(solution) => change({ solution })}
          onRun={tryIt}
          className="h-52"
        />
      </div>

      <div>
        <h2 className="text-lg font-bold">
          Hidden rows{" "}
          <span className="text-sm font-normal text-muted">(recommended)</span>
        </h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          The same tables with different rows. Folio also checks the query on
          these, so a learner can&apos;t pass by typing in the rows they see.
        </p>
        {hasHidden ? (
          <>
            <SqlEditor
              label="Hidden tables and rows"
              value={value.hidden_tables}
              onChange={(hidden_tables) => change({ hidden_tables })}
              className="h-72"
            />
            <button
              type="button"
              onClick={() => change({ hidden_tables: "" })}
              className="btn btn-quiet mt-2"
            >
              Remove hidden rows
            </button>
            {value.hidden_tables.trim() === value.tables.trim() && (
              <p className="mt-1.5 text-sm text-warn">
                These are still the same rows. Change some of them.
              </p>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => change({ hidden_tables: value.tables })}
            className="btn btn-secondary"
          >
            Copy my tables and change the rows
          </button>
        )}
      </div>

      <div>
        <button
          type="button"
          onClick={tryIt}
          disabled={busy}
          className="btn btn-secondary"
        >
          {busy ? "Trying..." : "Try my answer"}
        </button>
        <div aria-live="polite" className="mt-4 space-y-5">
          {error && <Notice kind="error">{error}</Notice>}
          {checks?.map((check) => (
            <section key={String(check.is_hidden)}>
              <h3 className="mb-2 font-semibold">
                {check.is_hidden
                  ? "On the hidden rows, the right answer is"
                  : "Learners are asked for this"}
              </h3>
              {check.result ? (
                <SqlGrid table={check.result} />
              ) : (
                <SqlTableList tables={check.tables} />
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
