import type { Expected, NamedTable, SqlTable } from "@/lib/sql";

const MAX_ROWS = 50;

/** One table of rows, the way a database tool shows it. */
export function SqlGrid({
  table,
  caption,
  inPanel = false,
}: {
  table: NamedTable | SqlTable;
  caption?: string;
  /** Inside a box that scrolls by itself, so this must not scroll too. */
  inPanel?: boolean;
}) {
  const types = "types" in table ? table.types : undefined;
  const total = table.total ?? table.rows.length;
  const rows = table.rows.slice(0, MAX_ROWS);
  const isNumber = table.columns.map((_, i) =>
    rows.some((row) => typeof row[i] === "number"),
  );
  return (
    <div>
      <div
        className={`card ${inPanel ? "w-max min-w-full overflow-clip" : "max-h-96 overflow-auto"}`}
        tabIndex={inPanel ? undefined : 0}
        role="region"
        aria-label={caption ?? "Rows"}
      >
        <table className="w-full border-collapse text-left text-sm">
          {caption && (
            <caption className="border-b border-line px-3 py-2 text-left font-mono font-semibold">
              {caption}
            </caption>
          )}
          <thead className="sticky top-0 bg-paper">
            <tr>
              {table.columns.map((column, i) => (
                <th
                  key={i}
                  scope="col"
                  className={`whitespace-nowrap px-3 py-2 font-mono font-semibold ${isNumber[i] ? "text-right" : ""}`}
                >
                  {column}
                  {types?.[i] && (
                    <span className="ml-1.5 text-xs font-normal text-muted">
                      {types[i].toLowerCase()}
                    </span>
                  )}
                </th>
              ))}
              {/* Takes the spare width, so the columns stay together on the left */}
              <td className="w-full" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-line">
                {row.map((value, j) => (
                  <td
                    key={j}
                    className={`whitespace-pre px-3 py-1.5 font-mono tabular-nums ${
                      typeof value === "number" ? "text-right" : ""
                    }`}
                  >
                    {value === null ? (
                      <span className="text-muted">NULL</span>
                    ) : (
                      String(value)
                    )}
                  </td>
                ))}
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 text-sm text-muted">
        {total === 1 ? "1 row" : `${total} rows`}
        {total > rows.length && `, the first ${rows.length} shown`}
      </p>
    </div>
  );
}

export function SqlTableList({
  tables,
  inPanel,
}: {
  tables: NamedTable[];
  inPanel?: boolean;
}) {
  return (
    <div className="space-y-4">
      {tables.map((table) => (
        <SqlGrid
          key={table.name}
          table={table}
          caption={table.name}
          inPanel={inPanel}
        />
      ))}
    </div>
  );
}

/** What the answer should give. */
export function SqlGoal({ expected }: { expected: Expected }) {
  if ("tables" in expected) return <SqlTableList tables={expected.tables} />;
  return (
    <>
      <SqlGrid table={expected.result} />
      <p className="text-sm text-muted">
        {expected.ordered
          ? "The order of the rows matters."
          : "The rows can be in any order."}
      </p>
    </>
  );
}
