/** Turns a CSV file into the SQL that makes a table of it. */

const MAX_ROWS = 1000; // what the playground can show
const MAX_COLUMNS = 50;
const ROWS_PER_INSERT = 100;

// Words that SQL reads as commands, so a column cannot have them as its plain name.
const TAKEN = new Set(
  "add all alter and as autoincrement between case check collate commit constraint create default deferrable delete distinct drop else escape except exists foreign from group having in index insert intersect into is isnull join limit not notnull null on or order primary references returning select set table then to transaction union unique update using values when where".split(
    " ",
  ),
);

/** Reads the text of a CSV file, also one that Excel saved with an older character set. */
async function readText(file: File) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Some programs put semicolons or tabs between values instead of commas. */
function findSeparator(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, "");
  const count = (mark: string) => firstLine.split(mark).length;
  return [",", ";", "\t"].sort((a, b) => count(b) - count(a))[0];
}

function parse(text: string, separator: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  const endRow = () => {
    row.push(value);
    if (row.some((v) => v.trim())) rows.push(row);
    row = [];
    value = "";
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') value += char;
      else if (text[i + 1] === '"') value += text[++i];
      else quoted = false;
    } else if (char === '"' && !value.trim()) {
      quoted = true;
      value = "";
    } else if (char === separator) {
      row.push(value);
      value = "";
    } else if (char === "\n") endRow();
    else if (char !== "\r") value += char;
  }
  endRow();
  return rows;
}

/** "Date of Birth" becomes date_of_birth, and never the same as one in `used`. */
function sqlName(text: string, fallback: string, used: Set<string>) {
  let name = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  if (!name) name = fallback;
  if (/^\d/.test(name) || name.startsWith("sqlite_")) name = `t_${name}`;
  if (TAKEN.has(name)) name += "_";
  let free = name;
  for (let n = 2; used.has(free); n++) free = `${name}_${n}`;
  used.add(free);
  return free;
}

// Not 0803..., which is a phone number: as a number it would lose its first 0.
const WHOLE = /^-?(0|[1-9]\d{0,14})$/;
const DECIMAL = /^-?(0|[1-9]\d{0,14})(\.\d+)?$/;

function typeOf(values: string[]) {
  const filled = values.filter((v) => v !== "");
  if (!filled.length) return "TEXT";
  if (filled.every((v) => WHOLE.test(v))) return "INTEGER";
  return filled.every((v) => DECIMAL.test(v)) ? "REAL" : "TEXT";
}

export type CsvTable = { name: string; sql: string; note: string };

/** `existing` is the SQL that is there already, so that the new table gets a name of its own. */
export async function csvToSql(
  file: File,
  existing: string,
): Promise<CsvTable> {
  if (file.size > 5_000_000)
    throw new Error("This file is too big. Use one under 5 MB.");
  const text = (await readText(file)).replace(/^\ufeff/, "");
  if (text.includes("\0"))
    throw new Error(
      "This isn't a CSV file. In Excel or Google Sheets, save or download it as CSV first.",
    );
  const [header, ...all] = parse(text, findSeparator(text));
  if (!header || !all.length)
    throw new Error(
      "This file needs a first row with column names, and at least one row under it.",
    );
  if (header.length > MAX_COLUMNS)
    throw new Error(`Use a file with at most ${MAX_COLUMNS} columns.`);

  const rows = all.slice(0, MAX_ROWS);
  const names = new Set<string>();
  const columns = header.map((title, i) => {
    const values = rows.map((row) => (row[i] ?? "").trim());
    return {
      name: sqlName(title, `column_${i + 1}`, names),
      type: typeOf(values),
      values,
    };
  });
  const made = [
    ...existing.matchAll(
      /create\s+table\s+(?:if\s+not\s+exists\s+)?["'`[]?(\w+)/gi,
    ),
  ].map((match) => match[1].toLowerCase());
  const name = sqlName(
    file.name.replace(/\.[^.]*$/, ""),
    "my_table",
    new Set(made),
  );

  const show = (value: string, type: string) =>
    value === ""
      ? "NULL"
      : type === "TEXT"
        ? `'${value.replace(/'/g, "''")}'`
        : value;
  const lines = rows.map(
    (_, i) => `  (${columns.map((c) => show(c.values[i], c.type)).join(", ")})`,
  );
  const inserts = [];
  for (let i = 0; i < lines.length; i += ROWS_PER_INSERT)
    inserts.push(
      `INSERT INTO ${name} VALUES\n${lines.slice(i, i + ROWS_PER_INSERT).join(",\n")};\n`,
    );
  return {
    name,
    sql: `CREATE TABLE ${name} (\n${columns
      .map((c) => `  ${c.name} ${c.type}`)
      .join(",\n")}\n);\n${inserts.join("")}`,
    note:
      all.length > MAX_ROWS
        ? `Added the first ${MAX_ROWS.toLocaleString()} of ${all.length.toLocaleString()} rows as the table ${name}.`
        : `Added as the table ${name}.`,
  };
}
