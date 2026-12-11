import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

/**
 * Format strings that the formatting library localizes itself, so they are always allowed:
 * Angular's named formats, date-fns `P`/`p` tokens, Moment and Day.js `L`/`LT` tokens.
 */
const LOCALIZED_FORMATS = new Set([
  // Angular DatePipe / formatDate
  "short",
  "medium",
  "long",
  "full",
  "shortDate",
  "mediumDate",
  "longDate",
  "fullDate",
  "shortTime",
  "mediumTime",
  "longTime",
  "fullTime",
]);
const LOCALIZED_TOKENS = [
  /^P{1,4}(p{1,4})?$/, // date-fns: P, PP, PPP, PPPP, Pp, PPpp ...
  /^p{1,4}$/,
  /^(LTS?|L{1,4}|l{1,4})$/, // Moment, Day.js (LocalizedFormat): LT, LTS, L, LL, LLL, LLLL, l ...
];

/** Machine formats (ISO 8601) that are not shown to people as-is, so they need no localization. */
const ISO_FORMATS = [
  /^(yyyy|YYYY)-MM-(dd|DD)$/,
  /^(yyyy|YYYY)-MM-(dd|DD)(T|'T'|\[T\])HH:mm(:ss(\.(SSS|sss))?)?(X{1,3}|x{1,3}|Z{1,2}|'Z'|\[Z\])?$/,
  /^%Y-%m-%d$/,
];

/** Letters that stand for a date or time field in Unicode (date-fns, Angular, Luxon), Moment and strftime. */
const FIELD_LETTERS = new Set(["y", "Y", "u", "M", "L", "d", "D", "H", "h", "k", "K", "m", "I"]);
/** Letters that may appear in a pattern without being a field that fixes the order. */
const OTHER_LETTERS = new Set([
  "E",
  "e",
  "c",
  "a",
  "A",
  "s",
  "S",
  "Q",
  "w",
  "W",
  "G",
  "z",
  "Z",
  "X",
  "x",
  "O",
  "B",
  "b",
  "j",
  "p",
]);

/** Removes quoted literals: `'at'` (Unicode, Angular, date-fns), `[at]` (Moment, Day.js). */
function stripLiterals(format: string): string {
  return format.replace(/'[^']*'/g, " ").replace(/\[[^\]]*\]/g, " ");
}

/**
 * Whether `format` is a fixed date/time pattern such as `dd/MM/yyyy` or `MMMM d, yyyy`: two or more date or
 * time fields in an order chosen by the developer, not by the user's locale. Localized presets (`shortDate`,
 * `PP`, `LL`), ISO 8601 machine formats and the `allow` list are not.
 */
export function isFixedDatePattern(
  format: string,
  allow: ReadonlySet<string> = new Set(),
): boolean {
  if (allow.has(format) || LOCALIZED_FORMATS.has(format)) return false;
  if (LOCALIZED_TOKENS.some((pattern) => pattern.test(format))) return false;
  if (ISO_FORMATS.some((pattern) => pattern.test(format))) return false;

  const parts = stripLiterals(format)
    .split(/[^A-Za-z]+/)
    .filter(Boolean);
  let fields = 0;
  for (const part of parts) {
    if (part === "Do") {
      fields++; // Moment's ordinal day
      continue;
    }
    const letter = part[0]!;
    // Every part must be one letter repeated (`dd`, `MMMM`), or this is prose, not a pattern.
    if (part !== letter.repeat(part.length)) return false;
    if (FIELD_LETTERS.has(letter)) fields++;
    else if (!OTHER_LETTERS.has(letter)) return false;
  }
  return fields >= 2;
}

const DATE_GETTERS = new Set([
  "getDate",
  "getDay",
  "getMonth",
  "getFullYear",
  "getYear",
  "getHours",
  "getMinutes",
  "getSeconds",
  "getUTCDate",
  "getUTCDay",
  "getUTCMonth",
  "getUTCFullYear",
  "getUTCHours",
  "getUTCMinutes",
  "getUTCSeconds",
]);

/** Whether `node` is a call such as `date.getMonth()`. */
export function isDateGetterCall(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.ChainExpression) return isDateGetterCall(node.expression);
  return (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    !node.callee.computed &&
    node.callee.property.type === AST_NODE_TYPES.Identifier &&
    DATE_GETTERS.has(node.callee.property.name)
  );
}

/**
 * The number of `Date` getter calls in an expression, looking through the shapes manual formatting uses:
 * `d.getMonth() + 1`, `String(d.getDate()).padStart(2, "0")`, `pad(d.getHours())`, `cond ? a : b`.
 */
export function countDateGetters(node: TSESTree.Node | null | undefined, depth = 0): number {
  if (!node || depth > 6) return 0;
  if (isDateGetterCall(node)) return 1;
  switch (node.type) {
    case AST_NODE_TYPES.ChainExpression:
      return countDateGetters(node.expression, depth + 1);
    case AST_NODE_TYPES.BinaryExpression:
      return countDateGetters(node.left, depth + 1) + countDateGetters(node.right, depth + 1);
    case AST_NODE_TYPES.ConditionalExpression:
      return Math.max(
        countDateGetters(node.consequent, depth + 1),
        countDateGetters(node.alternate, depth + 1),
      );
    case AST_NODE_TYPES.CallExpression:
      return (
        countDateGetters(node.callee, depth + 1) +
        node.arguments.reduce((sum, argument) => sum + countDateGetters(argument, depth + 1), 0)
      );
    case AST_NODE_TYPES.MemberExpression:
      return countDateGetters(node.object, depth + 1);
    case AST_NODE_TYPES.TemplateLiteral:
      return node.expressions.reduce(
        (sum, expression) => sum + countDateGetters(expression, depth + 1),
        0,
      );
    case AST_NODE_TYPES.TSAsExpression:
    case AST_NODE_TYPES.TSNonNullExpression:
      return countDateGetters(node.expression, depth + 1);
    default:
      return 0;
  }
}
