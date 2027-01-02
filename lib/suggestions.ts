/* eslint-disable @typescript-eslint/no-explicit-any */

// What the code checker calls each kind of suggestion, by number (from 1). Monaco uses the same names.
const KINDS =
  "Text Method Function Constructor Field Variable Class Interface Module Property Unit Value Enum Keyword Snippet Color File Reference Folder EnumMember Constant Struct Event Operator TypeParameter".split(
    " ",
  );

const toRange = (r: any) => ({
  startLineNumber: r.start.line + 1,
  startColumn: r.start.character + 1,
  endLineNumber: r.end.line + 1,
  endColumn: r.end.character + 1,
});

/** The checker's suggestions, in the form Monaco shows. `word` is the word being typed. */
export function toSuggestions(monaco: any, found: any, word: any) {
  const items: any[] = Array.isArray(found) ? found : (found?.items ?? []);
  return {
    incomplete: Boolean(found?.isIncomplete), // ask again as the word grows
    suggestions: items.map((item) => ({
      label: item.label,
      kind:
        monaco.languages.CompletionItemKind[KINDS[item.kind - 1]] ??
        monaco.languages.CompletionItemKind.Text,
      detail: item.detail,
      documentation: item.documentation?.value
        ? { value: item.documentation.value }
        : undefined,
      sortText: item.sortText,
      filterText: item.filterText,
      preselect: item.preselect,
      insertText: item.textEdit?.newText ?? item.insertText ?? item.label,
      insertTextRules:
        item.insertTextFormat === 2
          ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
          : undefined,
      range: item.textEdit?.range ? toRange(item.textEdit.range) : word,
      // Go adds the missing import for you
      additionalTextEdits: item.additionalTextEdits?.map((edit: any) => ({
        range: toRange(edit.range),
        text: edit.newText,
      })),
    })),
  };
}
