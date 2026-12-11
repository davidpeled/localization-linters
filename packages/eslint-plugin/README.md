# eslint-plugin-localization

[![npm](https://img.shields.io/npm/v/eslint-plugin-localization)](https://www.npmjs.com/package/eslint-plugin-localization)
[![CI](https://github.com/davidpeled/localization-linters/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/davidpeled/localization-linters/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/davidpeled/localization-linters/blob/main/LICENSE)

ESLint rules that make React and Angular apps localize every user-facing string, date and time: no hardcoded
text, translation keys that follow your format and exist in every language file, and dates that are never
formatted by hand or in the browser's default locale.

> **Pre-1.0.** Until 1.0, a minor version may change what a rule reports or rename a setting (the
> [changelog](https://github.com/davidpeled/localization-linters/blob/main/packages/eslint-plugin/CHANGELOG.md) says so); a patch version only fixes bugs. Rule names stay the same.

## Install

```sh
npm install --save-dev eslint-plugin-localization eslint
```

Requires ESLint 9 or 10 (flat config). Angular templates also need
[`@angular-eslint/template-parser`](https://www.npmjs.com/package/@angular-eslint/template-parser), which
`ng add @angular-eslint/schematics` already installs.

## Usage

### React

```js
// eslint.config.js
import localization from "eslint-plugin-localization";
import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended, // any config that parses TypeScript and JSX
  localization.configs.react,
  {
    rules: {
      // Check keys against your translation files (relative to where ESLint runs).
      "localization/translation-key-exists": ["error", { files: ["src/locales/*.json"] }],
    },
  },
];
```

### Angular

```js
// eslint.config.js
import angular from "angular-eslint";
import localization from "eslint-plugin-localization";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    files: ["**/*.ts"],
    extends: [...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ["**/*.html"],
    extends: [...angular.configs.templateRecommended], // sets @angular-eslint/template-parser
  },
  localization.configs.angular, // one entry for both: TypeScript rules and template rules
  {
    rules: {
      "localization/translation-key-exists": ["error", { files: ["src/assets/i18n/*.json"] }],
    },
  },
);
```

Projects that only use Angular's built-in i18n (`i18n` attributes, `$localize`) and no runtime translation
library get the template text check and the date rules; the key rules find no keys and stay quiet.

### Presets

| Preset                | Rules                                                  |
| --------------------- | ------------------------------------------------------ |
| `configs.recommended` | Every recommended rule that applies to both frameworks |
| `configs.react`       | `recommended` + `no-hardcoded-jsx-text`                |
| `configs.angular`     | `recommended` + `no-hardcoded-template-text`           |

Every preset sets its rules to `error`. See [examples/](../../examples) for a React and an Angular app that pass
every rule.

To turn on a single rule instead of a preset:

```js
import localization from "eslint-plugin-localization";

export default [
  { plugins: { localization }, rules: { "localization/require-explicit-locale": "error" } },
];
```

## Settings

The translation key rules share `settings.localization`. Every field is optional:

```js
{
  settings: {
    localization: {
      translationFunctions: ["t", "*.t", "*.instant"], // replace the list (see below)
      extraTranslationFunctions: ["tr"],               // or add to it
      translationPipes: ["translate", "transloco"],    // Angular pipes whose input is a key
      translationComponents: { Trans: "i18nKey", FormattedMessage: "id" }, // JSX component → key prop
      nsSeparator: ":",                                // i18next namespace separator; false for none
      keySeparator: ".",                               // nesting separator in translation files; false for flat keys
    },
  },
}
```

### Translation key sources

A translation key is the first argument of a call to a translation function (or its `id` property, for
`formatMessage({ id })`), the key prop of a translation component, or the input of a translation pipe. The
defaults cover the common libraries:

| Library                | Recognized by default                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| i18next, react-i18next | `t("…")`, `i18n.t("…")`, `<Trans i18nKey="…">`                                                          |
| react-intl (FormatJS)  | `formatMessage({ id: "…" })`, `intl.formatMessage(…)`, `<FormattedMessage id="…">`                      |
| ngx-translate          | `translate.instant("…")`, `translate.get("…")`, `translate.stream("…")`, `{{ '…' \| translate }}`       |
| Transloco              | `translate("…")`, `translocoService.translate("…")`, `{{ '…' \| transloco }}`, `t('…')` in `*transloco` |
| Extraction markers     | `marker("…")`                                                                                           |

In `translationFunctions`, `"t"` matches `t(…)`; `"translate.get"` matches `translate.get(…)` and
`this.translate.get(…)`; a leading `*` matches any receiver, so `"*.instant"` matches
`this.translateService.instant(…)`.

## Rules

<!-- Keep this table in sync with src/rules/index.ts -->

| Rule                                                                                           | Description                                                                                  | Framework | Recommended |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------- | ----------- |
| [`no-hardcoded-jsx-text`](../../docs/eslint-plugin/rules/no-hardcoded-jsx-text.md)             | No user-facing text in JSX: children and `title`, `alt`, `placeholder`, `aria-*` attributes  | React     | yes         |
| [`no-hardcoded-template-text`](../../docs/eslint-plugin/rules/no-hardcoded-template-text.md)   | No user-facing text in templates unless marked `i18n` or rendered through a translation pipe | Angular   | yes         |
| [`translation-key-format`](../../docs/eslint-plugin/rules/translation-key-format.md)           | Keys are identifiers in your format (`page.section.label`), not sentences                    | both      | yes         |
| [`translation-key-exists`](../../docs/eslint-plugin/rules/translation-key-exists.md)           | Every key exists in each translation file (JSON, nested or flat, i18next plurals)            | both      | yes         |
| [`no-dynamic-translation-keys`](../../docs/eslint-plugin/rules/no-dynamic-translation-keys.md) | Keys are string literals, so extraction tools and `translation-key-exists` can see them      | both      | no          |
| [`require-explicit-locale`](../../docs/eslint-plugin/rules/require-explicit-locale.md)         | `Intl.*`, `toLocale*String()` and `localeCompare()` receive the app's active locale          | both      | yes         |
| [`no-manual-date-formatting`](../../docs/eslint-plugin/rules/no-manual-date-formatting.md)     | No dates built from `getDate()`/`getMonth()`…, no `toDateString()`/`toUTCString()`           | both      | yes         |
| [`no-hardcoded-date-pattern`](../../docs/eslint-plugin/rules/no-hardcoded-date-pattern.md)     | No fixed patterns like `dd/MM/yyyy` in `format()`, `formatDate()` or the `date` pipe         | both      | yes         |

## Performance

The rules read single AST nodes and never touch the file system except `translation-key-exists`, which reads
each translation file once and re-reads it only when it changes. See [bench/BASELINE.md](bench/BASELINE.md).

```sh
npm run bench                                     # generated repos: 100, 1,000 and 5,000 files
npm run bench -- --sizes 2000x150 --runs 5        # <files>x<lines per file>
npm run bench -- --path ../my-app                 # any real repository (.ts, .tsx and .html files)
npm run bench -- --budget 5 --out bench-results   # fail above 5 ms of rule time per 1,000 lines
```

## Development

```sh
npm run new-rule <rule-name>   # from the repo root or this folder
npm test
npm run build
```

`new-rule` creates:

- `src/rules/<name>.ts`: the rule, built with `createRule` (typed options and messages, docs URL)
- `tests/rules/<name>.test.ts`: a `RuleTester` suite (typescript-eslint parser with JSX, runs in Vitest)
- `docs/eslint-plugin/rules/<name>.md` (repo root): the rule's documentation page

and registers the rule in `src/rules/index.ts`. Set `meta.docs.recommended: true` to add a rule to the presets,
and `meta.docs.frameworks` to `["react"]` or `["angular"]` for a rule that only applies to one framework.
Rules that read translation keys use `translationKeyListeners(context, onKey)` from `src/utils/translation-keys.ts`.

`tests/plugin.test.ts` checks that every registered rule has a doc, a test and a row in the table above.

## Structure

```
src/
  index.ts                    Plugin entry: meta, rules, presets
  rules/index.ts              Rule registry
  configs/recommended.ts      Preset rule lists, per framework
  utils/create-rule.ts        Rule factory (RuleCreator) and rule docs meta
  utils/settings.ts           `settings.localization` types and defaults
  utils/translation-keys.ts   Finds translation keys in TS, JSX and Angular templates
  utils/angular-template.ts   The template AST shapes the rules read
  utils/dates.ts              Fixed date pattern detection, Date getter detection
  utils/text.ts               Letters, static strings, excerpts
tests/
  setup-rule-tester.ts        RuleTesters (TSX and Angular templates) wired to Vitest
  plugin.test.ts              Plugin shape tests
  examples.test.ts            Lints examples/ with each preset
scripts/new-rule.ts           Rule generator
```

## Author and license

Created by David ([@davidpeled](https://github.com/davidpeled)). [MIT](LICENSE) licensed.
