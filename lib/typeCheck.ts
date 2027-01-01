import type { Monaco } from "@monaco-editor/react";
import type { WebFiles } from "./webPreview";

export type TypeMistake = {
  file: string;
  message: string;
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
};

type Message = string | { messageText: string; next?: Message[] };
type Found = {
  category: number; // 1 is an error
  start?: number;
  length?: number;
  messageText: Message;
};

const isTyped = (name: string) => /\.tsx?$/.test(name);
export const hasTypes = (files: WebFiles) => Object.keys(files).some(isTyped);

/** The rules for TypeScript, the same in the editor and in the check. */
export function compilerOptions(ts: Monaco["languages"]["typescript"]) {
  return {
    strict: true,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    allowJs: true,
    allowNonTsExtensions: true,
    esModuleInterop: true,
    skipLibCheck: true,
    noEmit: true,
  };
}

let reactTypes: Promise<void> | null = null;

/** Tells the checker what React looks like. Only the first check has to wait for it. */
function addReactTypes(ts: Monaco["languages"]["typescript"]) {
  reactTypes ??= fetch("/web-types")
    .then((response) => {
      if (!response.ok) throw new Error();
      return response.json();
    })
    .then((files: Record<string, string>) => {
      for (const [name, text] of Object.entries(files))
        ts.typescriptDefaults.addExtraLib(text, `file:///node_modules/${name}`);
    })
    .catch(() => {
      reactTypes = null; // so that the next Run tries again
      throw new Error();
    });
  return reactTypes;
}

/** The TypeScript part of the editor starts by itself, a moment after its first file. */
async function getWorker(ts: Monaco["languages"]["typescript"]) {
  for (let tries = 0; ; tries++) {
    try {
      return await ts.getTypeScriptWorker();
    } catch (error) {
      if (tries === 50) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
}

/** Packages come without their types here, so whatever they give is accepted. */
function otherPackages(files: WebFiles) {
  const names = new Set<string>();
  for (const code of Object.values(files))
    for (const [, name] of code.matchAll(
      /(?:\bfrom|\bimport|\bimport\s*\()\s*["']([^"'./][^"'\n]*)["']/g,
    ))
      if (!/^react(-dom)?($|\/)/.test(name)) names.add(name);
  return [...names].map((name) => `declare module ${JSON.stringify(name)};`);
}

const words = (message: Message): string =>
  typeof message === "string"
    ? message
    : [message.messageText, ...(message.next ?? []).map(words)].join("\n  ");

let checks = 0;

/** Looks for mistakes in the .ts and .tsx files. Throws if the check itself could not be done. */
export async function checkTypes(
  monaco: Monaco,
  files: WebFiles,
): Promise<TypeMistake[]> {
  const ts = monaco.languages.typescript;
  const folder = `file:///check-${++checks}/`;
  const code = Object.entries(files).filter(([name]) => !name.endsWith(".css"));
  const extra = ['declare module "*.css";', ...otherPackages(files)].join("\n");

  // Copies, because the editor itself only knows the files that were opened.
  const models = [...code, ["folio-packages.d.ts", extra]].map(
    ([name, text]) => ({
      name,
      model: monaco.editor.createModel(
        text,
        isTyped(name) ? "typescript" : "javascript",
        monaco.Uri.parse(folder + name),
      ),
    }),
  );
  try {
    ts.typescriptDefaults.setCompilerOptions(compilerOptions(ts));
    await addReactTypes(ts);
    const getFiles = await getWorker(ts);
    const worker = await getFiles(...models.map(({ model }) => model.uri));
    const mistakes: TypeMistake[] = [];
    for (const { name, model } of models) {
      if (!isTyped(name) || name.endsWith(".d.ts")) continue;
      const address = model.uri.toString();
      const found = [
        ...(await worker.getSyntacticDiagnostics(address)),
        ...(await worker.getSemanticDiagnostics(address)),
      ] as Found[];
      for (const { category, start = 0, length = 1, messageText } of found) {
        if (category !== 1) continue;
        const from = model.getPositionAt(start);
        const to = model.getPositionAt(start + length);
        mistakes.push({
          file: name,
          message: words(messageText),
          startLineNumber: from.lineNumber,
          startColumn: from.column,
          endLineNumber: to.lineNumber,
          endColumn: to.column,
        });
      }
    }
    return mistakes;
  } finally {
    models.forEach(({ model }) => model.dispose());
  }
}
