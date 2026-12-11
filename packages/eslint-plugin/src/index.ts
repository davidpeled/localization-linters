import type { TSESLint } from "@typescript-eslint/utils";
import { createRequire } from "node:module";
import { PREFIX, presetRules } from "./configs/recommended.js";
import { rules } from "./rules/index.js";

const require = createRequire(import.meta.url);
const { name, version } = require("../package.json") as { name: string; version: string };

type PresetName = "recommended" | "react" | "angular";

const plugin = {
  meta: { name, version },
  rules,
  configs: {} as Record<PresetName, TSESLint.FlatConfig.Config>,
} satisfies TSESLint.FlatConfig.Plugin;

/** Rules that apply to every framework: dates, times, locales and translation keys in TypeScript. */
plugin.configs.recommended = {
  name: `${PREFIX}/recommended`,
  plugins: { [PREFIX]: plugin },
  rules: presetRules(),
};

/** `recommended` plus hardcoded text in JSX. */
plugin.configs.react = {
  name: `${PREFIX}/react`,
  plugins: { [PREFIX]: plugin },
  rules: presetRules("react"),
};

/**
 * `recommended` plus hardcoded text in templates. The template rules only run on files parsed with
 * `@angular-eslint/template-parser` (`*.html` and inline templates in angular-eslint setups).
 */
plugin.configs.angular = {
  name: `${PREFIX}/angular`,
  plugins: { [PREFIX]: plugin },
  rules: presetRules("angular"),
};

export default plugin;
export { rules };
export type { LocalizationRule } from "./rules/index.js";
export type { LocalizationSettings } from "./utils/settings.js";
