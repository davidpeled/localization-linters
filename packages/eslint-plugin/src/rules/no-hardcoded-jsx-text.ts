import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../utils/create-rule.js";
import { getSettings } from "../utils/settings.js";
import { compilePattern, excerpt, hasLetters, staticString } from "../utils/text.js";

export const DEFAULT_TEXT_ATTRIBUTES = [
  "title",
  "alt",
  "placeholder",
  "label",
  "aria-label",
  "aria-description",
  "aria-placeholder",
  "aria-roledescription",
  "aria-valuetext",
];

const DEFAULT_IGNORE_ELEMENTS = ["code", "pre", "kbd", "samp", "script", "style"];

type Options = [
  {
    attributes?: string[];
    extraAttributes?: string[];
    ignoreElements?: string[];
    extraIgnoreElements?: string[];
    ignorePattern?: string;
  },
];
type MessageIds = "text" | "attribute";

function elementName(name: TSESTree.JSXTagNameExpression): string {
  if (name.type === AST_NODE_TYPES.JSXIdentifier) return name.name;
  if (name.type === AST_NODE_TYPES.JSXNamespacedName)
    return `${name.namespace.name}:${name.name.name}`;
  return `${elementName(name.object)}.${name.property.name}`;
}

function attributeName(attribute: TSESTree.JSXAttribute): string {
  return attribute.name.type === AST_NODE_TYPES.JSXIdentifier
    ? attribute.name.name
    : `${attribute.name.namespace.name}:${attribute.name.name.name}`;
}

export const noHardcodedJsxText = createRule<Options, MessageIds>({
  name: "no-hardcoded-jsx-text",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow user-facing text written directly in JSX; render it through a translation key",
      recommended: true,
      frameworks: ["react"],
    },
    messages: {
      text: 'Hardcoded text "{{text}}" is shown to users untranslated. Render it with a translation key, e.g. {t("…")}.',
      attribute:
        'Hardcoded {{attribute}}="{{text}}" is shown to users untranslated. Pass a translated string, e.g. {{attribute}}={t("…")}.',
    },
    defaultOptions: [{}],
    schema: [
      {
        type: "object",
        properties: {
          attributes: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description:
              "Attributes whose string values are shown to users. Replaces the defaults.",
          },
          extraAttributes: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Attributes added to the defaults.",
          },
          ignoreElements: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Elements whose content is never checked. Replaces the defaults.",
          },
          extraIgnoreElements: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Elements added to the ignored defaults.",
          },
          ignorePattern: {
            type: "string",
            description:
              "Regular expression (Unicode) for text to allow, tested on the trimmed text.",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const settings = getSettings(context);
    const attributes = new Set([
      ...(options.attributes ?? DEFAULT_TEXT_ATTRIBUTES),
      ...(options.extraAttributes ?? []),
    ]);
    const ignoreElements = new Set([
      ...(options.ignoreElements ?? DEFAULT_IGNORE_ELEMENTS),
      ...(options.extraIgnoreElements ?? []),
      // The children of <Trans i18nKey="..."> are its default text, not hardcoded text.
      ...settings.translationComponents.keys(),
    ]);
    const ignore = compilePattern(options.ignorePattern);

    const isUserText = (text: string): boolean =>
      hasLetters(text) && !(ignore && ignore.test(text.trim()));

    /** Whether the JSX child `node` sits inside an ignored element. */
    const insideIgnoredElement = (node: TSESTree.Node): boolean => {
      for (let current = node.parent; current; current = current.parent) {
        if (
          current.type === AST_NODE_TYPES.JSXElement &&
          ignoreElements.has(elementName(current.openingElement.name))
        ) {
          return true;
        }
      }
      return false;
    };

    const reportText = (node: TSESTree.Node, text: string): void => {
      if (!isUserText(text) || insideIgnoredElement(node)) return;
      context.report({ node, messageId: "text", data: { text: excerpt(text) } });
    };

    return {
      JSXText(node) {
        reportText(node, node.value);
      },
      "JSXExpressionContainer[expression.type=/^(Literal|TemplateLiteral)$/]"(
        node: TSESTree.JSXExpressionContainer,
      ) {
        if (
          node.parent.type !== AST_NODE_TYPES.JSXElement &&
          node.parent.type !== AST_NODE_TYPES.JSXFragment
        ) {
          return;
        }
        const text = staticString(node.expression);
        if (text !== null) reportText(node, text);
      },
      JSXAttribute(node) {
        const name = attributeName(node);
        if (!attributes.has(name) || !node.value) return;
        const value =
          node.value.type === AST_NODE_TYPES.JSXExpressionContainer
            ? staticString(node.value.expression)
            : staticString(node.value);
        if (value === null || !isUserText(value) || insideIgnoredElement(node.parent)) return;
        context.report({
          node: node.value,
          messageId: "attribute",
          data: { attribute: name, text: excerpt(value) },
        });
      },
    };
  },
});
