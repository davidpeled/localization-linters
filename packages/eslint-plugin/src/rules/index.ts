import type { TSESLint } from "@typescript-eslint/utils";
import type { LocalizationRuleDocs } from "../utils/create-rule.js";
import { noDynamicTranslationKeys } from "./no-dynamic-translation-keys.js";
import { noHardcodedDatePattern } from "./no-hardcoded-date-pattern.js";
import { noHardcodedJsxText } from "./no-hardcoded-jsx-text.js";
import { noHardcodedTemplateText } from "./no-hardcoded-template-text.js";
import { noManualDateFormatting } from "./no-manual-date-formatting.js";
import { requireExplicitLocale } from "./require-explicit-locale.js";
import { translationKeyExists } from "./translation-key-exists.js";
import { translationKeyFormat } from "./translation-key-format.js";
// new-rule: imports

/**
 * Registry of every rule in the plugin, keyed by rule name.
 *
 * Add new rules with `npm run new-rule <rule-name>`, which creates the rule,
 * its test and its doc, and registers it here.
 */
export type LocalizationRule = TSESLint.RuleModule<
  string,
  readonly unknown[],
  LocalizationRuleDocs
>;

export const rules: Record<string, LocalizationRule> = {
  "no-dynamic-translation-keys": noDynamicTranslationKeys,
  "no-hardcoded-date-pattern": noHardcodedDatePattern,
  "no-hardcoded-jsx-text": noHardcodedJsxText,
  "no-hardcoded-template-text": noHardcodedTemplateText,
  "no-manual-date-formatting": noManualDateFormatting,
  "require-explicit-locale": requireExplicitLocale,
  "translation-key-exists": translationKeyExists,
  "translation-key-format": translationKeyFormat,
  // new-rule: entries
};
