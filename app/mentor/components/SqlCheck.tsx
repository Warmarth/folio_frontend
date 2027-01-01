import { SqlGoal, SqlGrid } from "@/app/components/SqlTables";
import { parseSql, type Expected, type SqlTable } from "@/lib/sql";

/** One check of an SQL answer: the rows it gave next to the right ones. */
export default function SqlCheck({
  test,
}: {
  test: {
    stdin?: string | null;
    expected_output?: string | null;
    actual_output?: string | null;
    stderr?: string | null;
  };
}) {
  const expected = parseSql<Expected>(test.expected_output);
  const actual = parseSql<SqlTable>(test.actual_output);
  return (
    <div className="space-y-4 bg-paper px-4 py-4">
      {test.stderr && <p className="font-medium text-fail">{test.stderr}</p>}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <h4 className="font-semibold">Their result</h4>
          {actual ? (
            <SqlGrid table={actual} />
          ) : (
            <p className="text-sm text-muted">
              {expected && "tables" in expected
                ? "Their query changes the tables, so there is no list of rows."
                : "No rows."}
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <h4 className="font-semibold">Right answer</h4>
          {expected && <SqlGoal expected={expected} />}
        </div>
      </div>
      <details>
        <summary className="text-sm font-semibold text-muted">
          The tables it ran on
        </summary>
        <pre className="code-block mt-2 max-h-72">{test.stdin}</pre>
      </details>
    </div>
  );
}
