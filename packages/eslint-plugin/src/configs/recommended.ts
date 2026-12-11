import type { TSESLint } from "@typescript-eslint/utils";
import type { Framework } from "../utils/create-rule.js";
import { rules } from "../rules/index.js";

/** The prefix of every rule in a user's config: `localization/<rule>`. */
export const PREFIX = "localization";

/**
 * Every rule whose `meta.docs.recommended` is true and that applies to `framework`, at severity "error".
 * Without a framework: only the rules that apply to every framework (TypeScript code, dates, keys).
 */
export function presetRules(framework?: Framework): TSESLint.Linter.RulesRecord {
  return Object.fromEntries(
    Object.entries(rules)
      .filter(([, rule]) => rule.meta.docs?.recommended === true)
      .filter(([, rule]) => {
        const frameworks = rule.meta.docs?.frameworks;
        return !frameworks || (framework !== undefined && frameworks.includes(framework));
      })
      .map(([name]) => [`${PREFIX}/${name}`, "error" as const]),
  );
}
