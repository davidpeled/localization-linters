import { ESLintUtils } from "@typescript-eslint/utils";

/** Base URL for rule documentation. */
const DOCS_BASE_URL =
  "https://github.com/davidpeled/localization-linters/blob/main/docs/eslint-plugin/rules";

/** The frameworks a rule applies to. A rule for both reads TypeScript and, for Angular, templates. */
export type Framework = "react" | "angular";

export interface LocalizationRuleDocs {
  /** Whether the rule is enabled in the `recommended`, `react` and `angular` presets (for its frameworks). */
  recommended?: boolean;
  /** The presets the rule belongs to. A rule without `frameworks` belongs to every preset. */
  frameworks?: Framework[];
  /** Whether the rule needs type information (parserOptions.projectService). */
  requiresTypeChecking?: boolean;
}

/**
 * Factory for every rule in this plugin. Gives rules typed options,
 * typed message ids and a docs URL derived from the rule name.
 */
export const createRule = ESLintUtils.RuleCreator<LocalizationRuleDocs>(
  (name) => `${DOCS_BASE_URL}/${name}.md`,
);
