---
name: setup-localization-react
description: Add eslint-plugin-localization to a React project, map its i18n library and translation files to the plugin's settings, and set the rule severity the user chooses (error recommended). Use when the user wants to enforce that every user-facing string, date and time in a React app is localized, or to change how strictly the localization/* rules fail.
argument-hint: "[error|warn]"
---

# Set up the localization ESLint plugin (React)

[`eslint-plugin-localization`](https://www.npmjs.com/package/eslint-plugin-localization) checks that a React app
localizes everything a person reads: no text hardcoded in JSX, translation keys in a consistent format that
exist in every language file, and dates and times that go through a localized formatter with the app's active
locale. Full docs: https://github.com/davidpeled/localization-linters/tree/main/packages/eslint-plugin

Work through the steps in order. Every step should leave the project's lint run working.

## 1. Choose the severity

If the user already named a level (in their request or as an argument: `error` or `warn`), use it. Otherwise
ask once, and recommend **error**:

| Level             | What happens                                                         | When to pick it                                            |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------------------------------- |
| `error` (default) | A violation fails `eslint` with exit code 1, so CI and hooks fail.   | Recommended: untranslated text only stays out if enforced. |
| `warn`            | Violations are printed but the run passes (unless `--max-warnings`). | Adopting the rules in a large codebase step by step.       |

The user can also turn single rules `off` while they fix them, whichever level they pick.

## 2. Inspect the project

Before changing anything, find out:

- **Package manager**: `pnpm-lock.yaml` means pnpm, `yarn.lock` yarn, `bun.lockb`/`bun.lock` bun, otherwise npm.
  In a monorepo, install into the package that holds the app (or the root, if lint config lives there).
- **ESLint version and config**: the plugin needs ESLint 9 or 10 with a flat config (`eslint.config.js`,
  `.mjs`, `.cjs` or `.ts`). If the project still uses `.eslintrc*`, stop and tell the user it must migrate to a
  flat config first (`npx @eslint/migrate-config .eslintrc.json`); do not migrate without their go-ahead.
- **Parsing**: `.tsx` files need a config that parses TypeScript and JSX, usually `typescript-eslint`.
- **i18n library**: look in `package.json` for `react-i18next`/`i18next`, `react-intl`, `@lingui/react`, or a
  home-grown `t()`. Note the names of the translation functions and components the code actually uses
  (`t`, `i18n.t`, `intl.formatMessage`, `<Trans i18nKey>`, `<FormattedMessage id>`).
- **Translation files**: find the JSON files (`public/locales/*/translation.json`, `src/locales/*.json`,
  `src/i18n/*.json` ...). Note whether keys are nested or flat and whether i18next namespaces (`common:save`) are used.
- **Key format**: sample a dozen keys and note their shape (`home.title`, `HOME_TITLE`, `Home.Title` ...).

If the project has no i18n library at all, tell the user the key rules will find nothing to check until one is
set up, and that `no-hardcoded-jsx-text` will report every visible string. Ask whether to continue.

## 3. Install

```sh
npm install --save-dev eslint-plugin-localization   # or: pnpm add -D / yarn add -D / bun add -d
```

Add `eslint` (and `typescript-eslint` if needed) only if they are not already dependencies.

## 4. Add the plugin to the flat config

Add the preset after the configs that set up parsing:

```js
// eslint.config.js
import localization from "eslint-plugin-localization";
import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended, // whatever the project already has
  localization.configs.react, // every recommended rule at "error"
  {
    rules: {
      "localization/translation-key-exists": ["error", { files: ["src/locales/*.json"] }],
    },
  },
];
```

`localization.configs.react` turns every recommended rule on at `error`. For **warn**, add this right after it:

```js
  {
    rules: Object.fromEntries(
      Object.keys(localization.configs.react.rules).map((rule) => [rule, "warn"]),
    ),
  },
```

and use `"warn"` instead of `"error"` in the `translation-key-exists` entry.

To switch one rule off or change its level, add a later entry such as
`{ rules: { "localization/translation-key-format": "off" } }`. Keep the project's existing style (CommonJS,
`defineConfig`, TypeScript config file) rather than rewriting the file. Scope the entries with `files` if the
config also lints non-app code (scripts, the server).

## 5. Map the project's i18n setup

- **Translation files**: set `files` on `localization/translation-key-exists` to every language file, relative
  to where ESLint runs. A `*` in the file name matches any characters; for one folder per language, list each
  file (`public/locales/en/translation.json`, `public/locales/fr/translation.json`). Without `files` the rule
  checks nothing.
- **Translation functions and components**: the defaults cover i18next, react-i18next and react-intl. If the
  project wraps them (`const { tr } = useI18n()`), add the names through `settings.localization`:

  ```js
  {
    settings: {
      localization: {
        extraTranslationFunctions: ["tr", "*.tr"],
        translationComponents: { Trans: "i18nKey", FormattedMessage: "id", T: "k" },
        nsSeparator: ":", // i18next namespaces; false if keys never contain a namespace
        keySeparator: ".", // false if the JSON files are flat and keys contain no nesting
      },
    },
  },
  ```

- **Key format**: if the project's keys are not dotted lower camel case (`home.title`), set a pattern that
  matches the keys you sampled, so only real outliers are reported:
  `"localization/translation-key-format": ["error", { pattern: "^[A-Z][A-Z0-9_]*(\\.[A-Z][A-Z0-9_]*)+$" }]`.
- **Brand names and other text that is never translated**:
  `"localization/no-hardcoded-jsx-text": ["error", { ignorePattern: "^(ACME|GitHub)$" }]`.

The rule pages list every option:
https://github.com/davidpeled/localization-linters/tree/main/docs/eslint-plugin/rules

Mention the opt-in `localization/no-dynamic-translation-keys` (keys must be literals) to the user; turn it on
only if they want it.

## 6. Run it and report

Run the project's lint script (or `npx eslint .`). Then tell the user:

- the level you set and where (file and lines);
- how many `localization/*` problems were found, grouped by rule;
- the settings you added to match their i18n setup, and anything you could not map.

Do not fix the reported violations unless the user asks: adding keys means writing translations. If there are
many, suggest adopting rules in this order: `require-explicit-locale` and `no-manual-date-formatting` (small,
mechanical fixes), `no-hardcoded-date-pattern`, `translation-key-exists`, `translation-key-format`, then
`no-hardcoded-jsx-text`, which usually reports the most.
