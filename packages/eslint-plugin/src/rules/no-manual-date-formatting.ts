import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../utils/create-rule.js";
import { countDateGetters } from "../utils/dates.js";
import { selectorNames, staticString } from "../utils/text.js";

/** `Date` methods whose output is a fixed English format. */
const FIXED_FORMAT_METHODS = new Set([
  "toDateString",
  "toTimeString",
  "toUTCString",
  "toGMTString",
]);

type Options = [];
type MessageIds = "fixedMethod" | "assembled";

/** The operands of a `+` chain: `a + "/" + b` → [a, "/", b]. */
function concatOperands(
  node: TSESTree.BinaryExpression,
  out: TSESTree.Node[] = [],
): TSESTree.Node[] {
  for (const side of [node.left, node.right]) {
    if (side.type === AST_NODE_TYPES.BinaryExpression && side.operator === "+")
      concatOperands(side, out);
    else out.push(side);
  }
  return out;
}

export const noManualDateFormatting = createRule<Options, MessageIds>({
  name: "no-manual-date-formatting",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow building date and time strings by hand or with fixed-format `Date` methods",
      recommended: true,
    },
    messages: {
      fixedMethod:
        "{{name}}() always prints an English, fixed-order format. Format dates with the app's localized formatter (Intl.DateTimeFormat with the active locale, the date pipe, or the i18n library).",
      assembled:
        "This builds a date or time string from Date getters, which fixes the field order and separators for every language. Use the app's localized formatter (Intl.DateTimeFormat with the active locale, the date pipe, or the i18n library).",
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return {
      [`CallExpression[callee.property.name=${selectorNames([...FIXED_FORMAT_METHODS, "join"])}]`](
        node: TSESTree.CallExpression,
      ) {
        const callee = node.callee;
        if (
          callee.type === AST_NODE_TYPES.MemberExpression &&
          !callee.computed &&
          callee.property.type === AST_NODE_TYPES.Identifier
        ) {
          const name = callee.property.name;
          if (FIXED_FORMAT_METHODS.has(name) && node.arguments.length === 0) {
            context.report({ node: callee.property, messageId: "fixedMethod", data: { name } });
            return;
          }
          // [d.getDate(), d.getMonth() + 1, d.getFullYear()].join("/")
          if (
            name === "join" &&
            callee.object.type === AST_NODE_TYPES.ArrayExpression &&
            callee.object.elements.reduce(
              (sum, element) => sum + (element ? countDateGetters(element) : 0),
              0,
            ) >= 2
          ) {
            context.report({ node, messageId: "assembled" });
          }
        }
      },
      // `${d.getDate()}/${d.getMonth() + 1}`: two getters need two expressions (one expression that combines
      // getters with text is a `+` chain, reported below).
      "TemplateLiteral[expressions.length>1]"(node: TSESTree.TemplateLiteral) {
        if (node.parent.type === AST_NODE_TYPES.TaggedTemplateExpression) return;
        // Inside a `+` chain the BinaryExpression listener reports the whole expression once.
        if (node.parent.type === AST_NODE_TYPES.BinaryExpression && node.parent.operator === "+")
          return;
        if (countDateGetters(node) >= 2) context.report({ node, messageId: "assembled" });
      },
      // d.getDate() + "/" + (d.getMonth() + 1)
      'BinaryExpression[operator="+"]'(node: TSESTree.BinaryExpression) {
        if (node.parent.type === AST_NODE_TYPES.BinaryExpression && node.parent.operator === "+")
          return;
        const operands = concatOperands(node);
        const joinsText = operands.some(
          (operand) =>
            staticString(operand) !== null || operand.type === AST_NODE_TYPES.TemplateLiteral,
        );
        if (!joinsText) return;
        const getters = operands.reduce((sum, operand) => sum + countDateGetters(operand), 0);
        if (getters >= 2) context.report({ node, messageId: "assembled" });
      },
    };
  },
});
