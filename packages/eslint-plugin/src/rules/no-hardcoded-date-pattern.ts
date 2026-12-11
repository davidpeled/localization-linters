import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { templateString, type TemplateBindingPipe } from "../utils/angular-template.js";
import { createRule } from "../utils/create-rule.js";
import { isFixedDatePattern } from "../utils/dates.js";
import { selectorNames, staticString } from "../utils/text.js";

/**
 * Functions that take a format string: date-fns `format`, Angular `formatDate`, Moment / Day.js `.format()`,
 * Luxon `.toFormat()`, date-fns-tz `formatInTimeZone`. Matched by the called name, with or without a receiver.
 */
const DEFAULT_FUNCTIONS = ["format", "formatDate", "toFormat", "formatInTimeZone"];
/** Angular pipes that take a format argument: the built-in `date`, ngx-moment, ngx-date-fns. */
const DEFAULT_PIPES = ["date", "amDateFormat", "dfnsFormat"];

type Options = [
  {
    functions?: string[];
    pipes?: string[];
    allow?: string[];
  },
];
type MessageIds = "pattern";

function calledName(callee: TSESTree.Expression): string | null {
  if (callee.type === AST_NODE_TYPES.Identifier) return callee.name;
  if (
    callee.type === AST_NODE_TYPES.MemberExpression &&
    !callee.computed &&
    callee.property.type === AST_NODE_TYPES.Identifier
  ) {
    return callee.property.name;
  }
  return null;
}

export const noHardcodedDatePattern = createRule<Options, MessageIds>({
  name: "no-hardcoded-date-pattern",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow fixed date and time patterns such as `dd/MM/yyyy`; use the formatter's localized presets",
      recommended: true,
    },
    messages: {
      pattern:
        "The pattern \"{{pattern}}\" fixes the order and separators of the date for every language. Use a localized preset instead (Angular: 'shortDate', date-fns: 'P', Moment/Day.js: 'L', Intl.DateTimeFormat options).",
    },
    defaultOptions: [{}],
    schema: [
      {
        type: "object",
        properties: {
          functions: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description:
              "Names of the functions whose string arguments are date formats, called with or without a receiver. Replaces the defaults.",
          },
          pipes: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Angular pipes whose arguments are date formats. Replaces the defaults.",
          },
          allow: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Exact format strings to allow.",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const functions = new Set(options.functions ?? DEFAULT_FUNCTIONS);
    const pipes = new Set(options.pipes ?? DEFAULT_PIPES);
    const allow = new Set(options.allow ?? []);

    const names = selectorNames(functions);
    const listeners: Record<string, (node: never) => void> = {
      [`CallExpression[callee.name=${names}], CallExpression[callee.property.name=${names}]`]: (
        node: TSESTree.CallExpression,
      ) => {
        const name = calledName(node.callee);
        if (!name || !functions.has(name)) return;
        for (const argument of node.arguments) {
          const pattern = staticString(argument);
          if (pattern !== null && isFixedDatePattern(pattern, allow)) {
            context.report({ node: argument, messageId: "pattern", data: { pattern } });
          }
        }
      },
      // Angular templates: {{ value | date: 'dd/MM/yyyy' }}
      [`BindingPipe[name=${selectorNames(pipes)}]`]: (node: TemplateBindingPipe) => {
        for (const argument of node.args) {
          const pattern = templateString(argument);
          if (pattern !== null && isFixedDatePattern(pattern, allow)) {
            context.report({ loc: argument.loc, messageId: "pattern", data: { pattern } });
          }
        }
      },
    };
    return listeners;
  },
});
