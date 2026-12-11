# localization/translation-key-exists

Require every translation key to exist in each configured translation file.

**React and Angular.** In every preset, but it checks nothing until you list your translation files.

## Rule details

A key that is missing from a translation file shows up in the UI as the raw key (`home.title`) or as the
fallback language. This rule reads your JSON translation files and reports every literal key that is missing
from any of them, so a key added in code but not in `fr.json` fails the lint run, not a user in France.

- Nested files (`{ "home": { "title": "…" } }`) and flat files (`{ "home.title": "…" }`) both work. Nested levels
  are joined with `settings.localization.keySeparator` (default `.`).
- Only leaves count: `t("home")` is missing when `home` is a group of keys.
- i18next plurals: `t("cart.items", { count })` exists when `cart.items_one`, `cart.items_other` (or another
  CLDR suffix: `zero`, `two`, `few`, `many`) exists.
- An i18next namespace prefix (`common:home.title`) is removed before the lookup.
- Files are re-read when they change, so the rule stays correct in an editor session.

Keys are found the same way as in [`translation-key-format`](translation-key-format.md). Computed keys
(`t(name)`) cannot be checked; turn on [`no-dynamic-translation-keys`](no-dynamic-translation-keys.md) to
keep them out.

Given `src/assets/i18n/en.json`:

```json
{
  "home": { "title": "Home" },
  "cart": { "items_one": "{{count}} item", "items_other": "{{count}} items" }
}
```

Examples of **incorrect** code:

```ts
t("home.subtitle"); // Translation key "home.subtitle" is missing from src/assets/i18n/en.json.
t("home");
```

Examples of **correct** code:

```ts
t("home.title");
t("cart.items", { count });
```

## Options

```js
{
  "localization/translation-key-exists": ["error", {
    // JSON files, relative to ESLint's working directory. A `*` in the file name matches any characters.
    files: ["src/assets/i18n/*.json"],
  }],
}
```

Without `files` the rule does nothing. A file that does not exist, a pattern that matches no file, or a file
that is not valid JSON stops the lint run with an error naming it.

## Limits

- Namespaces are removed, not resolved: with i18next namespaces in separate files, list the files of the
  namespaces your code uses, or keep one rule entry per folder with `files` overrides.
- Only JSON files are read.
