"use client";

import { useState } from "react";
import { sqlRequest, type SqlAnswer } from "@/lib/sql";
import SqlEditor from "./SqlEditor";
import { SqlGrid, SqlTableList } from "./SqlTables";
import { Empty, Notice } from "./ui";

const STORAGE_KEY = "folio-sql";
const STARTER = {
  tables: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT,
  city TEXT
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER REFERENCES customers (id),
  amount INTEGER
);

INSERT INTO customers VALUES
  (1, 'Ada', 'Lagos'),
  (2, 'Bola', 'Abuja'),
  (3, 'Chidi', 'Enugu');
INSERT INTO orders VALUES
  (1, 1, 12000),
  (2, 1, 4500),
  (3, 2, 8000);
`,
  query: `SELECT customers.name, SUM(orders.amount) AS spent
FROM customers
JOIN orders ON orders.customer_id = customers.id
GROUP BY customers.id
ORDER BY spent DESC;
`,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "");
    if (typeof saved.tables === "string" && typeof saved.query === "string")
      return saved as typeof STARTER;
  } catch {}
  return STARTER;
}

/** Your own tables and queries, with nothing graded. */
export default function SqlPlayground() {
  const [sql, setSql] = useState(load);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<SqlAnswer | null>(null);

  function change(next: typeof STARTER) {
    setSql(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  async function run() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await sqlRequest<{ data: SqlAnswer }>(
        "/playground/sql",
        { tables: sql.tables, code: sql.query },
      );
      setAnswer(data);
    } catch (err) {
      setAnswer(null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    if (
      window.confirm(
        "Go back to the example? Your tables and query will be lost.",
      )
    )
      change(STARTER);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <div className="space-y-4">
        <SqlEditor
          label="Tables"
          value={sql.tables}
          onChange={(tables) => change({ ...sql, tables })}
          onRun={run}
          className="h-[38vh]"
          right={
            <button
              type="button"
              onClick={reset}
              className="min-h-9 rounded px-3 text-white/80 hover:bg-white/10"
            >
              Reset
            </button>
          }
        />
        <SqlEditor
          label="Query"
          value={sql.query}
          onChange={(query) => change({ ...sql, query })}
          onRun={run}
          className="h-[34vh]"
          right={
            <button
              type="button"
              onClick={run}
              disabled={busy}
              title="Ctrl+Enter"
              className="min-h-9 rounded-md bg-marker px-5 font-semibold text-ink hover:bg-marker/90 disabled:opacity-60"
            >
              {busy ? "Running..." : "Run"}
            </button>
          }
        />
      </div>

      <div aria-live="polite" className="space-y-6">
        {error && <Notice kind="error">{error}</Notice>}
        {!answer && !error && (
          <Empty>Press Run to see the result and your tables here.</Empty>
        )}
        {answer?.error && (
          <Notice kind="error">
            {answer.in_setup ? "In your tables: " : ""}
            {answer.error}
          </Notice>
        )}
        {answer && !answer.error && (
          <>
            <section>
              <h2 className="mb-3 text-lg font-bold">Result</h2>
              {answer.result ? (
                <SqlGrid table={answer.result} />
              ) : (
                <p className="text-muted">
                  Done. The query returned no rows to show.
                </p>
              )}
            </section>
            {answer.tables.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-bold">Tables after running</h2>
                <SqlTableList tables={answer.tables} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
