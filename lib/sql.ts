export type SqlTable = {
  columns: string[];
  rows: (string | number | null)[][];
  total?: number; // when only the first rows are here
};
export type NamedTable = SqlTable & { name: string; types?: string[] };

/** What the right answer gives: rows, or the tables as they should be afterwards. */
export type Expected =
  { result: SqlTable; ordered: boolean } | { tables: NamedTable[] };

export type SqlAnswer = {
  error: string | null;
  in_setup?: boolean;
  result: SqlTable | null;
  tables: NamedTable[];
};

/** Reads a table that was saved as text. Returns null if it is something else. */
export function parseSql<T>(text?: string | null): T | null {
  try {
    const value = JSON.parse(text ?? "");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

export async function sqlRequest<T>(path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("access_token")}`,
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Try again in a minute.");
  }
  const data = await response.json().catch(() => ({}));
  if (response.ok) return data;
  throw new Error(
    response.status === 401 || response.status === 422
      ? "Your session has expired. Sign in again: your query is kept in this browser."
      : data.message || "Something went wrong. Try again.",
  );
}

/** What a mentor writes for an SQL exercise. */
export type SqlFields = {
  tables: string;
  hidden_tables: string;
  solution: string;
};

export const SQL_EXAMPLE: SqlFields = {
  tables: `CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT,
  price INTEGER,
  stock INTEGER
);

INSERT INTO products VALUES
  (1, 'Rice 50kg', 78000, 4),
  (2, 'Beans 10kg', 21000, 0),
  (3, 'Palm oil 5L', 11500, 9);
`,
  hidden_tables: "",
  solution: `SELECT name, price
FROM products
WHERE stock > 0
ORDER BY price;
`,
};
