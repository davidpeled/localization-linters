# localization/require-explicit-locale

Require `Intl` formatters and `toLocale*` methods to receive the app's active locale.

**React and Angular.** In every preset.

## Rule details

Without a locale argument, `Intl.DateTimeFormat`, `toLocaleDateString()` and friends use the browser's or the
server's default locale. That is often not the language the user picked in the app: a French UI on an
English-language laptop shows English month names, and server-side rendering uses the server's locale, so the
HTML and the hydrated page disagree. Pass the app's active locale (`i18n.language`, Angular's `LOCALE_ID`,
`useIntl().locale`).

The rule reports, when the locale argument is missing, `undefined`, `void 0` or `[]`:

- `new Intl.X(…)` and `Intl.X(…)` for `DateTimeFormat`, `NumberFormat`, `RelativeTimeFormat`, `ListFormat`,
  `PluralRules`, `DisplayNames`, `Collator` and `DurationFormat` (first argument);
- `toLocaleString`, `toLocaleDateString` and `toLocaleTimeString` (first argument), on dates and numbers alike;
- `localeCompare` (second argument), which sorts differently per language.

`Intl.DateTimeFormat().resolvedOptions()` is allowed: it reads the user's time zone and settings, it does not
format anything.

Examples of **incorrect** code:

```ts
new Intl.DateTimeFormat().format(date);
new Intl.NumberFormat(undefined, { style: "currency", currency: "EUR" });
date.toLocaleDateString();
price.toLocaleString();
names.sort((a, b) => a.localeCompare(b));
```

Examples of **correct** code:

```ts
new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" }).format(date);
date.toLocaleDateString(this.localeId);
names.sort((a, b) => a.localeCompare(b, locale));
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
```

## Options

None.

## Limits

The rule has no type information, so `toLocaleString()` on any value is reported, and a variable holding
`undefined` is not.
