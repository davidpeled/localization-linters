import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

const LETTER = /\p{L}/u;

/** Whether `text` holds a letter in any script, so a person would read it as words. */
export function hasLetters(text: string): boolean {
  return LETTER.test(text);
}

/** The value of a string literal or of a template literal without expressions, otherwise `null`. */
export function staticString(node: TSESTree.Node | null | undefined): string | null {
  if (!node) return null;
  if (node.type === AST_NODE_TYPES.Literal && typeof node.value === "string") return node.value;
  if (node.type === AST_NODE_TYPES.TemplateLiteral && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? null;
  }
  return null;
}

/** `ignorePattern` compiled once per pattern string. */
const patterns = new Map<string, RegExp>();
export function compilePattern(source: string | undefined, flags = "u"): RegExp | null {
  if (!source) return null;
  let regex = patterns.get(`${flags}:${source}`);
  if (!regex) {
    regex = new RegExp(source, flags);
    patterns.set(`${flags}:${source}`, regex);
  }
  return regex;
}

/** A short, single-line excerpt of `text` for messages. */
export function excerpt(text: string, max = 40): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

/**
 * An esquery regex that matches exactly one of `names`, for selectors such as
 * `CallExpression[callee.property.name=/^(format|toFormat)$/]`. Filtering in the selector means ESLint does not
 * call the listener (and does not time it) for the many nodes the rule would ignore.
 */
export function selectorNames(names: Iterable<string>): string {
  const escaped = [...names].map((name) => name.replace(/[$.*+?^()[\]{}|\\/]/g, "\\$&"));
  return `/^(${escaped.join("|")})$/`;
}
