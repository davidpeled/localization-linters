---
name: setup-localization-angular
description: Add eslint-plugin-localization to an Angular project (TypeScript and templates), map its i18n setup and translation files to the plugin's settings, and set the rule severity the user chooses (error recommended). Use when the user wants to enforce that every user-facing string, date and time in an Angular app is localized, or to change how strictly the localization/* rules fail.
argument-hint: "[error|warn]"
---

# Set up the localization ESLint plugin (Angular)

[`eslint-plugin-localization`](https://www.npmjs.com/package/eslint-plugin-localization) checks that an Angular
app localizes everything a person reads: no text in templates without `i18n` or a translation pipe, translation
keys in a consistent format that exist in every language file, and dates and times that go through a localized
formatter (`date` pipe presets, `formatDate` with `LOCALE_ID`) instead of fixed patterns or hand-built strings.
Full docs: https://github.com/davidpeled/localization-linters/tree/main/packages/eslint-plugin

Work through the steps in order. Every step should leave the project's lint run working.

## 1. Choose the severity

If the user already named a level (in their request or as an argument: `error` or `warn`), use it. Otherwise
ask once, and recommend **error**:

| Level             | What happens                                                          | When to pick it                                            |
| ----------------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| `error` (default) | A violation fails `ng lint` / `eslint` with exit code 1, so CI fails. | Recommended: untranslated text only stays out if enforced. |
| `warn`            | Violations are printed but the run passes (unless `--max-warnings`).  | Adopting the rules in a large codebase step by step.       |

The user can also turn single rules `off` while they fix them, whichever level they pick.

## 2. Inspect the project

Before changing anything, find out:

- **Package manager**: `pnpm-lock.yaml` means pnpm, `yarn.lock` yarn, `bun.lockb`/`bun.lock` bun, otherwise npm.
- **ESLint setup**: the plugin needs ESLint 9 or 10 with a flat config. Angular projects usually get it from
  `ng add angular-eslint`, which also installs `@angular-eslint/template-parser` and lints `*.html` (and inline
  templates through `angular.processInlineTemplates`). If the project has no ESLint yet, tell the user and offer
  `ng add angular-eslint` first. If it still uses `.eslintrc*`, stop and tell the user it must migrate to a flat
  config first (`ng g angular-eslint:convert-json-to-flat-config` or `npx @eslint/migrate-config`); do not migrate
  without their go-ahead.
- **i18n approach**: look in `package.json` and the templates.
  - Angular's built-in i18n (`@angular/localize`, `i18n` attributes, `$localize`): the template rule accepts
    `i18n` and `i18n-<attr>`; the key rules have nothing to check (there are no keys in code).
  - ngx-translate (`@ngx-translate/core`): `| translate`, `translate.instant('…')`, `<p translate>`.
  - Transloco (`@jsverse/transloco`): `| transloco`, `*transloco="let t"` with `t('…')`, `translate('…')`.
    Note any wrapper the code uses instead (`this.i18n.get('…')`, a custom pipe such as `| tr`).
- **Translation files**: usually `src/assets/i18n/*.json` or `public/i18n/*.json`. Note whether keys are
  nested or flat.
- **Key format**: sample a dozen keys and note their shape (`home.title`, `HOME.TITLE`, `home_title` ...).

## 3. Install

```sh
npm install --save-dev eslint-plugin-localization   # or: pnpm add -D / yarn add -D / bun add -d
```

## 4. Add the plugin to the flat config

Add the preset after the angular-eslint entries. One entry covers both TypeScript and templates: each rule only
reacts to its own syntax.

```js
// eslint.config.js
import localization from "eslint-plugin-localization";

export default tseslint.config(
  // ...the existing **/*.ts and **/*.html entries from angular-eslint
  localization.configs.angular, // every recommended rule at "error"
  {
    rules: {
      "localization/translation-key-exists": ["error", { files: ["src/assets/i18n/*.json"] }],
    },
  },
);
```

For **warn**, add this right after the preset:

```js
  {
    rules: Object.fromEntries(
      Object.keys(localization.configs.angular.rules).map((rule) => [rule, "warn"]),
    ),
  },
```

and use `"warn"` instead of `"error"` in the `translation-key-exists` entry.

To switch one rule off or change its level, add a later entry such as
`{ rules: { "localization/translation-key-format": "off" } }`. Keep the project's existing style rather than
rewriting the file. In an Nx or multi-project workspace, add the entries to each app's config, or to the shared
base config if every app is localized.

## 5. Map the project's i18n setup

- **Translation files**: set `files` on `localization/translation-key-exists` to every language file, relative
  to where ESLint runs (the workspace root for `ng lint`). A `*` in the file name matches any characters.
  Without `files` the rule checks nothing. For built-in i18n only, leave it out.
- **Pipes and functions**: the defaults cover ngx-translate and Transloco. Add wrappers through
  `settings.localization`:

  ```js
  {
    settings: {
      localization: {
        translationPipes: ["translate", "transloco", "tr"],
        extraTranslationFunctions: ["i18n.get", "*.translateKey"],
      },
    },
  },
  ```

- **Key format**: if the project's keys are not dotted lower camel case (`home.title`), set a pattern that
  matches the keys you sampled: `"localization/translation-key-format": ["error", { pattern: "^[A-Z][A-Z0-9_]*(\\.[A-Z][A-Z0-9_]*)+$" }]`.
- **Elements whose text is never translated**: icon fonts other than `<mat-icon>`, brand components:
  `"localization/no-hardcoded-template-text": ["error", { extraIgnoreElements: ["fa-icon", "app-logo"], ignorePattern: "^(ACME)$" }]`.
- **Date pipes**: if the project has its own date pipe that takes a format (`| appDate: 'dd/MM'`), add it:
  `"localization/no-hardcoded-date-pattern": ["error", { pipes: ["date", "appDate"] }]`.

The rule pages list every option:
https://github.com/davidpeled/localization-linters/tree/main/docs/eslint-plugin/rules

Mention the opt-in `localization/no-dynamic-translation-keys` (keys must be literals, so
`{{ item.labelKey | translate }}` is reported) to the user; turn it on only if they want it.

## 6. Run it and report

Run `ng lint` (or the project's lint script, or `npx eslint .`). Then tell the user:

- the level you set and where (file and lines);
- how many `localization/*` problems were found, grouped by rule;
- the settings you added to match their i18n setup, and anything you could not map.

Do not fix the reported violations unless the user asks: adding keys means writing translations. If there are
many, suggest adopting rules in this order: `require-explicit-locale` and `no-manual-date-formatting` (small,
mechanical fixes), `no-hardcoded-date-pattern` (switch to `'shortDate'`-style presets),
`translation-key-exists`, `translation-key-format`, then `no-hardcoded-template-text`, which usually reports
the most.
