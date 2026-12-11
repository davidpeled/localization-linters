import { createRule } from "../utils/create-rule.js";
import { excerpt } from "../utils/text.js";
import { translationKeyListeners } from "../utils/translation-keys.js";

type Options = [];
type MessageIds = "dynamic";

export const noDynamicTranslationKeys = createRule<Options, MessageIds>({
  name: "no-dynamic-translation-keys",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require translation keys to be string literals, so they can be extracted and checked",
      recommended: false,
    },
    messages: {
      dynamic:
        "The translation key `{{source}}` is computed at runtime, so extraction tools and translation-key-exists cannot see it. Pass a string literal, or map each case to a literal key.",
    },
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return translationKeyListeners(context, (reference) => {
      if (reference.kind !== "dynamic") return;
      context.report({
        loc: reference.loc,
        messageId: "dynamic",
        data: { source: excerpt(reference.source) },
      });
    });
  },
});
