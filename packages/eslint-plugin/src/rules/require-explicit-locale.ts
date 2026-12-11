import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../utils/create-rule.js";
import { selectorNames } from "../utils/text.js";

/** `Intl` constructors; the locale is their first argument. */
const INTL_CONSTRUCTORS = new Set([
  "DateTimeFormat",
  "NumberFormat",
  "RelativeTimeFormat",
  "ListFormat",
  "PluralRules",
  "DisplayNames",
  "Collator",
  "DurationFormat",
]);

/** Locale-sensitive methods and the index of their `locales` argument. */
const LOCALE_METHODS = new Map([
  ["toLocaleString", 0],
  ["toLocaleDateString", 0],
  ["toLocaleTimeString", 0],
  ["localeCompare", 1],
]);

type Options = [];
type MessageIds = "intl" | "method";

/** Whether the locale argument is left out or is a stand-in for "the runtime's default". */
function isMissingLocale(argument: TSESTree.CallExpressionArgument | undefined): boolean {
  if (!argument) return true;
  if (argument.type === AST_NODE_TYPES.Identifier) return argument.name === "undefined";
  if (argument.type === AST_NODE_TYPES.UnaryExpression) return argument.operator === "void";
  if (argument.type === AST_NODE_TYPES.ArrayExpression) return argument.elements.length === 0;
  return false;
}

/** `Intl.X` or `globalThis.Intl.X`, returning `X`. */
function intlMember(callee: TSESTree.Expression): string | null {
  if (callee.type !== AST_NODE_TYPES.MemberExpression || callee.computed) return null;
  if (callee.property.type !== AST_NODE_TYPES.Identifier) return null;
  const object = callee.object;
  const isIntl =
    (object.type === AST_NODE_TYPES.Identifier && object.name === "Intl") ||
    (object.type === AST_NODE_TYPES.MemberExpression &&
      !object.computed &&
      object.property.type === AST_NODE_TYPES.Identifier &&
      object.property.name === "Intl");
  return isIntl ? callee.property.name : null;
}

/** `Intl.DateTimeFormat().resolvedOptions()`: reading the user's settings, not formatting. */
function readsResolvedOptions(node: TSESTree.Node): boolean {
  const parent = node.parent;
  return (
    parent?.type === AST_NODE_TYPES.MemberExpression &&
    parent.object === node &&
    !parent.computed &&
    parent.property.type === AST_NODE_TYPES.Identifier &&
    parent.property.name === "resolvedOptions"
  );
}

export const requireExplicitLocale = createRule<Options, MessageIds>({
  name: "require-explicit-locale",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `Intl` formatters and `toLocale*` methods to receive the app's active locale",
      recommended: true,
    },
    messages: {
      intl: "Intl.{{name}} without a locale formats with the browser's default locale, not the language the user chose in the app. Pass the active locale as the first argument.",
      method:
        "{{name}}() without a locale formats with the browser's default locale, not the language the user chose in the app. Pass the active locale.",
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const checkIntl = (node: TSESTree.NewExpression | TSESTree.CallExpression): void => {
      const name = intlMember(node.callee);
      if (!name || !INTL_CONSTRUCTORS.has(name)) return;
      if (!isMissingLocale(node.arguments[0]) || readsResolvedOptions(node)) return;
      context.report({ node, messageId: "intl", data: { name } });
    };

    const intl = selectorNames(INTL_CONSTRUCTORS);
    const called = selectorNames([...INTL_CONSTRUCTORS, ...LOCALE_METHODS.keys()]);
    return {
      [`NewExpression[callee.property.name=${intl}]`]: checkIntl,
      [`CallExpression[callee.property.name=${called}]`](node: TSESTree.CallExpression) {
        checkIntl(node);
        const callee = node.callee;
        if (
          callee.type !== AST_NODE_TYPES.MemberExpression ||
          callee.computed ||
          callee.property.type !== AST_NODE_TYPES.Identifier
        ) {
          return;
        }
        const index = LOCALE_METHODS.get(callee.property.name);
        if (index === undefined || !isMissingLocale(node.arguments[index])) return;
        context.report({
          node: callee.property,
          messageId: "method",
          data: { name: callee.property.name },
        });
      },
    };
  },
});
