# localization/no-manual-date-formatting

Disallow building date and time strings by hand or with fixed-format `Date` methods.

**React and Angular.** In every preset.

## Rule details

`` `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}` `` prints `3/4/2026` for everyone, which is
March 4th in the US and April 3rd in most of Europe. Field order, separators, 12- or 24-hour clocks and month
names all depend on the user's locale, so dates and times must go through a localized formatter.

The rule reports:

- `toDateString()`, `toTimeString()`, `toUTCString()` and `toGMTString()` called without arguments: they always
  print a fixed English format;
- template literals, `+` concatenations and `[…].join(sep)` that combine two or more `Date` getter calls
  (`getDate`, `getMonth`, `getFullYear`, `getHours`, `getMinutes`, `getSeconds`, `getDay`, their `getUTC*`
  forms), also through `String(…)`, `.padStart(…)`, helper calls, `?:` and `+ 1`.

A single getter (`` `© ${d.getFullYear()} ACME` ``), arithmetic without text (`d.getHours() * 60 + d.getMinutes()`)
and tagged templates (``sql`…` ``) are fine. `toISOString()` is a machine format and is never reported.

Examples of **incorrect** code:

```ts
const label = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const label = [d.getDate(), d.getMonth() + 1, d.getFullYear()].join(".");
const label = d.toDateString();
```

Examples of **correct** code:

```ts
const label = new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(d);
const time = new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(d);
const label = formatDate(d, "shortDate", this.localeId); // Angular
const payload = { createdAt: d.toISOString() };
```

## Options

None.
