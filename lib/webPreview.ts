/**
 * Turns a learner's files into one page for the preview.
 *
 * The page runs in a sandboxed iframe that counts as a different website, so the code in it cannot
 * read Folio's storage or the learner's login. It reports back only through postMessage.
 */
export type WebKind = "page" | "react";
export type WebFiles = Record<string, string>;
export type ConsoleLine = { level: "log" | "warn" | "error"; text: string };

/** The file that is shown first. A React app can start from App.jsx, or from App.tsx. */
export function entryOf(kind: WebKind, files: WebFiles) {
  if (kind === "page") return "index.html";
  return Object.hasOwn(files, "App.tsx") ? "App.tsx" : "App.jsx";
}

export const STARTERS: Record<WebKind, WebFiles> = {
  page: {
    "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>My page</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <h1>Hello</h1>
    <p>You have clicked <strong id="count">0</strong> times.</p>
    <button id="add">Click me</button>

    <script src="script.js"></script>
  </body>
</html>
`,
    "style.css": `body {
  font-family: system-ui, sans-serif;
  padding: 2rem;
}

button {
  padding: 0.75rem 1.25rem;
  border: 0;
  border-radius: 8px;
  background: #0f6b5c;
  color: white;
  font-size: 1rem;
  cursor: pointer;
}
`,
    "script.js": `const button = document.querySelector("#add");
const count = document.querySelector("#count");

let clicks = 0;

button.addEventListener("click", () => {
  clicks = clicks + 1;
  count.textContent = clicks;
  console.log("Clicked", clicks);
});
`,
  },
  react: {
    "App.jsx": `import { useState } from "react";
import Greeting from "./Greeting";
import "./style.css";

export default function App() {
  const [clicks, setClicks] = useState(0);

  return (
    <main>
      <Greeting name="Ada" />
      <p>You have clicked {clicks} times.</p>
      <button onClick={() => setClicks(clicks + 1)}>Click me</button>
    </main>
  );
}
`,
    "Greeting.jsx": `export default function Greeting({ name }) {
  return <h1>Hello, {name}</h1>;
}
`,
    "style.css": `body {
  font-family: system-ui, sans-serif;
  padding: 2rem;
}

button {
  padding: 0.75rem 1.25rem;
  border: 0;
  border-radius: 8px;
  background: #0f6b5c;
  color: white;
  font-size: 1rem;
  cursor: pointer;
}
`,
  },
};

/** The same React app, in TypeScript. */
export const TYPED_STARTER: WebFiles = {
  "App.tsx": STARTERS.react["App.jsx"],
  "Greeting.tsx": `type Props = {
  name: string;
};

export default function Greeting({ name }: Props) {
  return <h1>Hello, {name}</h1>;
}
`,
  "style.css": STARTERS.react["style.css"],
};

const REACT = "19.2.7";
const CDN = "https://esm.sh";
const PACKAGES: Record<string, string> = {
  react: `${CDN}/react@${REACT}`,
  "react/jsx-runtime": `${CDN}/react@${REACT}/jsx-runtime?external=react`,
  "react-dom": `${CDN}/react-dom@${REACT}?external=react`,
  "react-dom/client": `${CDN}/react-dom@${REACT}/client?external=react`,
};

// Runs first inside the preview: sends the console and any errors to Folio.
const REPORTER = `(() => {
  const show = (value) => {
    if (typeof value === "string") return value;
    if (value instanceof Error) return String(value);
    if (value instanceof Element) return value.outerHTML.slice(0, 500);
    if (typeof value === "function") return "function " + (value.name || "");
    try { return JSON.stringify(value, null, 2) ?? String(value); } catch { return String(value); }
  };
  const send = (level, values) => parent.postMessage({ folioPreview: true, level, text: values.map(show).join(" ").slice(0, 5000) }, "*");
  window.__report = (error) => send("error", [error]);
  for (const [name, level] of [["log", "log"], ["info", "log"], ["debug", "log"], ["warn", "warn"], ["error", "error"]]) {
    const original = console[name].bind(console);
    console[name] = (...values) => { send(level, values); original(...values); };
  }
  addEventListener("error", (event) => {
    if (event.target !== window) return;
    send("error", [event.error || event.message]);
  });
  addEventListener("unhandledrejection", (event) => send("error", [event.reason]));
  // The preview is a single page: following a link or a form would replace the learner's work.
  addEventListener("click", (event) => {
    const link = event.target.closest?.("a[href]");
    if (!link || event.defaultPrevented || link.getAttribute("href").startsWith("#")) return;
    event.preventDefault();
    send("warn", ["Links to other pages don't open in the preview: " + link.getAttribute("href")]);
  });
  addEventListener("submit", (event) => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    send("warn", ["The form was sent. Use event.preventDefault() in a submit listener to handle it yourself."]);
  });
})();`;

// Loads the learner's modules, then shows the default export of the first file.
const REACT_RUNNER = `(async () => {
  const { files, packages, entry } = JSON.parse(document.getElementById("project").textContent);
  const loaded = {};
  try {
    await Promise.all(packages.map(async (name) => {
      try { loaded[name] = { ...(await import(name)), __esModule: true }; }
      catch { throw new Error('Could not load "' + name + '". Check its name and your internet connection.'); }
    }));
    const modules = {};
    const load = (name) => {
      if (!name.startsWith(".")) return loaded[name];
      const base = name.replace(/^\\.\\//, "");
      const file = [base, base + ".jsx", base + ".js", base + ".tsx", base + ".ts"].find((n) => Object.hasOwn(files, n));
      if (!file) throw new Error('There is no file called "' + base + '".');
      if (modules[file]) return modules[file].exports;
      const module = (modules[file] = { exports: {} });
      if (file.endsWith(".css")) {
        document.head.append(Object.assign(document.createElement("style"), { textContent: files[file] }));
      } else {
        new Function("require", "module", "exports", files[file] + "\\n//# sourceURL=" + file)(load, module, module.exports);
      }
      return module.exports;
    };
    const App = load("./" + entry).default;
    if (typeof App !== "function") throw new Error(entry + " must have a default export: export default function App() { ... }");
    const options = { onUncaughtError: __report, onRecoverableError: __report };
    loaded["react-dom/client"].createRoot(document.getElementById("root"), options)
      .render(loaded["react/jsx-runtime"].jsx(App, {}));
  } catch (error) { __report(error); }
})();`;

// Text that goes inside <script> or <style> must not be able to close it early.
const inside = (tag: "script" | "style", text: string) =>
  text.replace(new RegExp(`</(?=${tag})`, "gi"), "<\\/");

function buildPage(files: WebFiles) {
  const problems: string[] = [];
  const page = new DOMParser().parseFromString(
    files["index.html"],
    "text/html",
  );
  const find = (address: string) => {
    const name = address.replace(/^\.?\//, "");
    if (/^(https?:)?\/\//.test(address) || address.startsWith("data:"))
      return null;
    if (Object.hasOwn(files, name)) return files[name];
    problems.push(
      `index.html asks for "${address}", but there is no file with that name.`,
    );
    return null;
  };

  page
    .querySelectorAll<HTMLLinkElement>("link[rel=stylesheet][href]")
    .forEach((link) => {
      const css = find(link.getAttribute("href")!);
      if (css === null) return;
      const style = page.createElement("style");
      style.textContent = inside("style", css);
      link.replaceWith(style);
    });
  page.querySelectorAll<HTMLScriptElement>("script[src]").forEach((script) => {
    const code = find(script.getAttribute("src")!);
    if (code === null) return;
    script.removeAttribute("src");
    script.textContent = inside("script", code);
    // "defer" only works on scripts with an address, so do what it means: run at the end.
    if (script.hasAttribute("defer")) page.body.append(script);
  });

  const reporter = page.createElement("script");
  reporter.textContent = REPORTER;
  page.head.prepend(reporter);
  return {
    html: `<!doctype html>\n${page.documentElement.outerHTML}`,
    problems,
  };
}

async function buildReact(files: WebFiles) {
  const { transform } = await import("sucrase");
  const ready: WebFiles = {};
  const packages = new Set(["react", "react/jsx-runtime", "react-dom/client"]);
  for (const [name, code] of Object.entries(files)) {
    if (name.endsWith(".css")) {
      ready[name] = code;
      continue;
    }
    try {
      ready[name] = transform(code, {
        transforms: [
          "jsx",
          "imports",
          ...(/\.tsx?$/.test(name) ? (["typescript"] as const) : []),
        ],
        jsxRuntime: "automatic",
        production: true,
        filePath: name,
      }).code;
    } catch (error) {
      return {
        html: null,
        problems: [
          error instanceof Error
            ? error.message.replace("Error transforming ", "")
            : String(error),
        ],
      };
    }
    for (const [, wanted] of ready[name].matchAll(
      /require\(['"]([^'"]+)['"]\)/g,
    )) {
      if (!wanted.startsWith(".")) packages.add(wanted);
    }
  }

  // Other packages come from the same place, and share the one copy of React.
  const imports = { ...PACKAGES };
  for (const name of packages)
    imports[name] ??= `${CDN}/${name}?external=react,react-dom`;
  const json = (value: unknown) =>
    JSON.stringify(value).replace(/</g, "\\u003c");

  return {
    html: `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<script>${REPORTER}</script>
<script type="importmap">${json({ imports })}</script>
</head>
<body>
<div id="root"></div>
<script type="application/json" id="project">${json({ files: ready, packages: [...packages], entry: entryOf("react", files) })}</script>
<script type="module">${REACT_RUNNER}</script>
</body>
</html>`,
    problems: [] as string[],
  };
}

/** html is null when the code has a mistake that stops it from running at all. */
export async function buildPreview(
  kind: WebKind,
  files: WebFiles,
): Promise<{ html: string | null; problems: string[] }> {
  return kind === "react" ? buildReact(files) : buildPage(files);
}

export const WEB_LABEL: Record<WebKind, string> = {
  page: "HTML, CSS, JavaScript",
  react: "React",
};

export const isWebKind = (mode?: string): mode is WebKind =>
  mode === "page" || mode === "react";

/** Files travel to and from the server as JSON text. Returns null if the text is something else. */
export function parseFiles(
  kind: WebKind,
  text?: string | null,
): WebFiles | null {
  try {
    const files = JSON.parse(text ?? "");
    const good =
      files &&
      typeof files[entryOf(kind, files)] === "string" &&
      Object.values(files).every((c) => typeof c === "string");
    return good ? files : null;
  } catch {
    return null;
  }
}
