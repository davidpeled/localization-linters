import {
  elementName,
  hasAttribute,
  templateAncestors,
  templateString,
  type TemplateBoundAttribute,
  type TemplateElement,
  type TemplateInterpolation,
  type TemplateLiteralPrimitive,
  type TemplateNode,
  type TemplateText,
  type TemplateTextAttribute,
} from "../utils/angular-template.js";
import { createRule } from "../utils/create-rule.js";
import { compilePattern, excerpt, hasLetters } from "../utils/text.js";
import { DEFAULT_TEXT_ATTRIBUTES } from "./no-hardcoded-jsx-text.js";

const DEFAULT_IGNORE_ELEMENTS = ["code", "pre", "kbd", "samp", "script", "style", "mat-icon"];
/** Attributes that mark an element's content as translated (ngx-translate, Transloco) or not to be bound. */
const DEFAULT_TRANSLATED_ATTRIBUTES = ["translate", "transloco", "ngNonBindable"];

type Options = [
  {
    attributes?: string[];
    extraAttributes?: string[];
    ignoreElements?: string[];
    extraIgnoreElements?: string[];
    translatedAttributes?: string[];
    ignorePattern?: string;
  },
];
type MessageIds = "text" | "attribute" | "literal";

export const noHardcodedTemplateText = createRule<Options, MessageIds>({
  name: "no-hardcoded-template-text",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow user-facing text in Angular templates that is not marked with i18n or translated through a pipe",
      recommended: true,
      frameworks: ["angular"],
    },
    messages: {
      text: 'Hardcoded text "{{text}}" is shown to users untranslated. Mark the element with i18n or render a translation key through the translate pipe.',
      attribute:
        'Hardcoded {{attribute}}="{{text}}" is shown to users untranslated. Add i18n-{{attribute}} or bind a translated value, e.g. [{{attribute}}]="\'…\' | translate".',
      literal:
        'The string "{{text}}" is shown to users untranslated. Render a translation key through the translate pipe instead.',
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
            description: "Attributes whose values are shown to users. Replaces the defaults.",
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
            description:
              "Elements whose content and attributes are never checked. Replaces the defaults.",
          },
          extraIgnoreElements: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description: "Elements added to the ignored defaults.",
          },
          translatedAttributes: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description:
              "Attributes that mark an element's content as translated. Replaces the defaults.",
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
    const attributes = new Set([
      ...(options.attributes ?? DEFAULT_TEXT_ATTRIBUTES),
      ...(options.extraAttributes ?? []),
    ]);
    const ignoreElements = new Set(
      [
        ...(options.ignoreElements ?? DEFAULT_IGNORE_ELEMENTS),
        ...(options.extraIgnoreElements ?? []),
      ].map((name) => name.toLowerCase()),
    );
    const translatedAttributes = options.translatedAttributes ?? DEFAULT_TRANSLATED_ATTRIBUTES;
    const ignore = compilePattern(options.ignorePattern);

    const isUserText = (text: string): boolean =>
      hasLetters(text) && !(ignore && ignore.test(text.trim()));

    /** Whether `element` or an element around it is one whose content is never checked (`<code>`, `<mat-icon>`). */
    const insideIgnoredElement = (element: TemplateElement | undefined): boolean => {
      if (!element) return false;
      if (ignoreElements.has(elementName(element))) return true;
      for (const ancestor of templateAncestors(element)) {
        if (ignoreElements.has(elementName(ancestor))) return true;
      }
      return false;
    };

    /** Whether content inside `node` is translated (an `i18n` ancestor, a translate directive) or ignored. */
    const isHandledContent = (node: TemplateNode): boolean => {
      for (const element of templateAncestors(node)) {
        if (element.i18n) return true;
        if (ignoreElements.has(elementName(element))) return true;
        if (translatedAttributes.some((name) => hasAttribute(element, name))) return true;
      }
      return false;
    };

    /**
     * Where an expression is rendered: `"text"` for element content (`{{ … }}`), the attribute name for a
     * checked attribute (`title="{{ … }}"`, `[title]="…"`), or `null` when it is not shown as text.
     */
    const renderedAs = (expression: TemplateNode): "text" | { attribute: string } | null => {
      const source = expression.parent;
      if (source?.type !== "ASTWithSource") return null;
      const owner = source.parent;
      if (owner?.type === "BoundText") return isHandledContent(owner) ? null : "text";
      if (owner?.type !== "BoundAttribute") return null;
      const attribute = owner as TemplateBoundAttribute;
      if (!attributes.has(attribute.name) || attribute.i18n) return null;
      return insideIgnoredElement(attribute.parent as TemplateElement | undefined)
        ? null
        : { attribute: attribute.name };
    };

    const listeners: Record<string, (node: never) => void> = {
      Text(node: TemplateText) {
        if (!isUserText(node.value) || isHandledContent(node)) return;
        context.report({ loc: node.loc, messageId: "text", data: { text: excerpt(node.value) } });
      },
      // Text around interpolations: `Hello {{ name }}` is one BoundText whose Interpolation holds "Hello ".
      Interpolation(node: TemplateInterpolation) {
        const text = node.strings.join(" ");
        if (!isUserText(text)) return;
        const target = renderedAs(node);
        if (target === "text") {
          context.report({ loc: node.loc, messageId: "text", data: { text: excerpt(text) } });
        } else if (target) {
          context.report({
            loc: node.loc,
            messageId: "attribute",
            data: { attribute: target.attribute, text: excerpt(text) },
          });
        }
      },
      // `{{ 'Hello' }}`, `[title]="'Hello'"`: a string literal rendered as-is, not through a pipe or call.
      LiteralPrimitive(node: TemplateLiteralPrimitive) {
        const text = templateString(node);
        if (text === null || !isUserText(text)) return;
        const parent = node.parent;
        const expression = parent?.type === "Interpolation" ? parent : node;
        if (!renderedAs(expression)) return;
        context.report({ loc: node.loc, messageId: "literal", data: { text: excerpt(text) } });
      },
      TextAttribute(node: TemplateTextAttribute) {
        if (!attributes.has(node.name) || node.i18n || !isUserText(node.value)) return;
        // Static attributes of structural directives (`*ngFor`) live in templateAttrs, not on an element.
        const owner = node.parent as TemplateElement | undefined;
        if (!owner?.attributes.includes(node) || insideIgnoredElement(owner)) return;
        context.report({
          loc: node.loc,
          messageId: "attribute",
          data: { attribute: node.name, text: excerpt(node.value) },
        });
      },
    };
    return listeners;
  },
});
