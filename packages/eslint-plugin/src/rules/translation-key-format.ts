import { createRule } from "../utils/create-rule.js";
import { getSettings } from "../utils/settings.js";
import { compilePattern } from "../utils/text.js";
import { stripNamespace, translationKeyListeners } from "../utils/translation-keys.js";

/** Dotted, lower camel case segments, at least two: `home.title`, `checkout.payment.cardNumber`. */
export const DEFAULT_KEY_PATTERN = "^[a-z][a-zA-Z0-9_]*(\\.[a-z][a-zA-Z0-9_]*)+$";

type Options = [{ pattern?: string }];
type MessageIds = "format";

export const translationKeyFormat = createRule<Options, MessageIds>({
  name: "translation-key-format",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require translation keys to be identifiers in the project's key format, not sentences",
      recommended: true,
    },
    messages: {
      format:
        'Translation key "{{key}}" does not match the key format /{{pattern}}/. Use a stable identifier such as "page.section.label", not the displayed text.',
    },
    defaultOptions: [{}],
    schema: [
      {
        type: "object",
        properties: {
          pattern: {
            type: "string",
            description:
              "Regular expression (Unicode) every key must match, after its namespace is removed.",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const source = options.pattern ?? DEFAULT_KEY_PATTERN;
    const pattern = compilePattern(source)!;
    const { nsSeparator } = getSettings(context);
    return translationKeyListeners(context, (reference) => {
      if (reference.kind !== "static") return;
      const key = stripNamespace(reference.key, nsSeparator);
      if (pattern.test(key)) return;
      context.report({
        loc: reference.loc,
        messageId: "format",
        data: { key: reference.key, pattern: source },
      });
    });
  },
});
