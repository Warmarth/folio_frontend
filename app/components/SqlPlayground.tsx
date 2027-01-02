"use client";

import { useEffect, useRef, useState } from "react";
import { csvToSql } from "@/lib/csv";
import { sqlRequest, type NamedTable, type SqlAnswer } from "@/lib/sql";
import SqlEditor from "./SqlEditor";
import { SqlGrid, SqlTableList } from "./SqlTables";
import { Empty, Notice } from "./ui";

const MAX_TABLES = 200_000; // characters, the same as on the server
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

const ask = (tables: string, code: string) =>
  sqlRequest<{ data: SqlAnswer }>("/playground/sql", { tables, code }).then(
    ({ data }) => data,
  );

const runButton =
  "min-h-9 rounded-md bg-marker px-5 font-semibold text-ink hover:bg-marker/90 disabled:opacity-60";
const quietButton = "min-h-9 rounded px-3 text-white/80 hover:bg-white/10";

/** Make tables and see them, then query them, with nothing graded. */
// Two rows of two boxes. Each pair is equally tall, and both rows fit on a laptop screen.
const BOX = "h-[45vh] min-h-72 xl:h-[36vh]";

/** A box beside an editor, with its title level with the editor's. */
function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-live="polite"
      className="card flex max-h-[70vh] min-w-0 flex-col overflow-hidden xl:h-[36vh] xl:min-h-72"
    >
      <h2 className="flex min-h-13 shrink-0 items-center border-b border-line px-4 text-sm font-semibold">
        {title}
      </h2>
      <div
        tabIndex={0}
        role="region"
        aria-label={title}
        className="min-h-0 flex-1 overflow-auto p-4"
      >
        {children}
      </div>
    </section>
  );
}

export default function SqlPlayground() {
  const [sql, setSql] = useState(load);
  const [busy, setBusy] = useState<"tables" | "query" | null>(null);
  // The tables as they were made, and the SQL that made them.
  const [loaded, setLoaded] = useState<{ sql: string; tables: NamedTable[] }>();
  const [tablesError, setTablesError] = useState("");
  const [answer, setAnswer] = useState<SqlAnswer | null>(null);
  const [queryError, setQueryError] = useState("");
  const [note, setNote] = useState("");
  const [notSaved, setNotSaved] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  function change(next: typeof STARTER) {
    setSql(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setNotSaved(false);
    } catch {
      setNotSaved(true);
    }
  }

  function showTables(made: string, data: SqlAnswer) {
    setTablesError(data.error ?? "");
    setLoaded(data.error ? undefined : { sql: made, tables: data.tables });
  }

  async function runTables(made = sql.tables) {
    if (busy) return;
    setBusy("tables");
    setAnswer(null);
    setQueryError("");
    try {
      showTables(made, await ask(made, ""));
    } catch (err) {
      setLoaded(undefined);
      setTablesError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function runQuery() {
    if (busy) return;
    setBusy("query");
    setAnswer(null);
    setQueryError("");
    try {
      // New tables are shown as they are before the query can change them.
      if (loaded?.sql !== sql.tables) {
        const made = await ask(sql.tables, "");
        showTables(sql.tables, made);
        if (made.error) {
          setQueryError("There is a mistake in your tables. Fix that first.");
          return;
        }
      }
      const data = await ask(sql.tables, sql.query);
      setAnswer(data);
      setQueryError(data.error ?? "");
    } catch (err) {
      setQueryError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  // Show what is there when the page opens, before anything is written.
  useEffect(() => {
    let current = true;
    ask(sql.tables, "").then(
      (data) => current && showTables(sql.tables, data),
      () => {}, // pressing Run says what is wrong
    );
    return () => {
      current = false;
    };
    // Only once: after that, people press Run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addFile(csv?: File) {
    if (!csv) return;
    setNote("");
    try {
      const before = sql.tables === STARTER.tables ? "" : sql.tables.trim();
      const table = await csvToSql(csv, before);
      const tables = before ? `${before}\n\n${table.sql}` : table.sql;
      if (tables.length > MAX_TABLES)
        throw new Error(
          "That is too much for the playground. Use fewer rows or columns.",
        );
      change({
        tables,
        query: before ? sql.query : `SELECT *\nFROM ${table.name}\nLIMIT 10;\n`,
      });
      setNote(table.note);
      await runTables(tables);
    } catch (err) {
      setTablesError(err instanceof Error ? err.message : String(err));
    }
  }

  function reset() {
    if (
      !window.confirm(
        "Go back to the example? Your tables and query will be lost.",
      )
    )
      return;
    setNote("");
    change(STARTER);
    runTables(STARTER.tables);
  }

  const edited = loaded && loaded.sql !== sql.tables;
  const changed =
    answer &&
    !answer.error &&
    loaded &&
    JSON.stringify(answer.tables) !== JSON.stringify(loaded.tables);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div className="min-w-0">
        <SqlEditor
          label="1. Tables"
          value={sql.tables}
          onChange={(tables) => change({ ...sql, tables })}
          onRun={() => runTables()}
          className={BOX}
          right={
            <>
              <button type="button" onClick={reset} className={quietButton}>
                Reset
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => file.current?.click()}
                className={quietButton}
              >
                Upload CSV
              </button>
              <button
                type="button"
                onClick={() => runTables()}
                disabled={busy !== null}
                title="Ctrl+Enter"
                className={runButton}
              >
                {busy === "tables" ? "Loading..." : "Run tables"}
              </button>
            </>
          }
        />
        <input
          ref={file}
          type="file"
          accept=".csv,.tsv,.txt,text/csv"
          aria-label="CSV file"
          className="hidden"
          onChange={(event) => {
            addFile(event.target.files?.[0]);
            event.target.value = ""; // so the same file can be chosen again
          }}
        />
      </div>

      <Panel title="Your tables">
        {note && <p className="mb-3 text-sm text-muted">{note}</p>}
        {tablesError && <Notice kind="error">{tablesError}</Notice>}
        {edited && (
          <p className="mb-3 text-sm text-warn">
            You changed the tables. Press Run tables to see them again.
          </p>
        )}
        {!loaded && !tablesError && (
          <Empty>Press Run tables to see your tables here.</Empty>
        )}
        {loaded && loaded.tables.length === 0 && (
          <Empty>There are no tables yet. Start with CREATE TABLE.</Empty>
        )}
        {loaded && <SqlTableList tables={loaded.tables} inPanel />}
      </Panel>

      <SqlEditor
        label="2. Query"
        value={sql.query}
        onChange={(query) => change({ ...sql, query })}
        onRun={runQuery}
        className={BOX}
        right={
          <button
            type="button"
            onClick={runQuery}
            disabled={busy !== null}
            title="Ctrl+Enter"
            className={runButton}
          >
            {busy === "query" ? "Running..." : "Run query"}
          </button>
        }
      />

      <Panel title="Result">
        {queryError && <Notice kind="error">{queryError}</Notice>}
        {!answer && !queryError && (
          <Empty>Press Run query to see what it gives.</Empty>
        )}
        {answer && !answer.error && (
          <div className="space-y-6">
            {answer.result ? (
              <SqlGrid table={answer.result} inPanel />
            ) : (
              <p className="text-muted">
                Done. The query returned no rows to show.
              </p>
            )}
            {changed && (
              <div>
                <h3 className="font-bold">Your tables after this query</h3>
                <p className="mb-3 text-sm text-muted">
                  The next run starts again from the tables above.
                </p>
                <SqlTableList tables={answer.tables} inPanel />
              </div>
            )}
          </div>
        )}
      </Panel>

      <div className="xl:col-span-2">
        <p className="text-sm text-muted">
          Write your tables, or upload a CSV file of up to 1,000 rows. Folio
          doesn&apos;t keep them: they are saved only in this browser.
        </p>
        {notSaved && (
          <p className="mt-1.5 text-sm text-warn">
            Not saved: your browser&apos;s storage is full or off.
          </p>
        )}
      </div>
    </div>
  );
}
