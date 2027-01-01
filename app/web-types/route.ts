import { readFile } from "node:fs/promises";
import path from "node:path";

// Made once, when the site is built.
export const dynamic = "force-static";

const FILES = [
  "@types/react/index.d.ts",
  "@types/react/global.d.ts",
  "@types/react/jsx-runtime.d.ts",
  "@types/react-dom/index.d.ts",
  "@types/react-dom/client.d.ts",
  "csstype/index.d.ts",
];

/** What React's types look like, for checking learners' TypeScript in their browser. */
export async function GET() {
  const files = await Promise.all(
    FILES.map(async (name) => {
      const text = await readFile(
        path.join(process.cwd(), "node_modules", name),
        "utf8",
      );
      return [name, text.replace(/^\s*\/\*\*[\s\S]*?\*\/\n/gm, "")]; // most of it is comments
    }),
  );
  return Response.json(Object.fromEntries(files));
}
