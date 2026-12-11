# localization/no-hardcoded-date-pattern

Disallow fixed date and time patterns such as `dd/MM/yyyy`; use the formatter's localized presets.

**React and Angular.** In every preset.

## Rule details

`format(date, "dd/MM/yyyy")` passes a locale to the library but still fixes the order and separators: a US user
reads `03/04/2026` as March 4th. Every date library has presets that follow the locale; use them.

| Library              | Fixed pattern (reported)   | Localized preset (allowed)                                  |
| -------------------- | -------------------------- | ----------------------------------------------------------- |
| Angular `date` pipe  | `'dd/MM/yyyy'`, `'HH:mm'`  | `'shortDate'`, `'mediumDate'`, `'shortTime'`, `'short'` ... |
| Angular `formatDate` | `'dd/MM/yyyy'`             | `'shortDate'` ...                                           |
| date-fns             | `'MM/dd/yyyy'`, `'h:mm a'` | `'P'`, `'PP'`, `'PPP'`, `'p'`, `'Pp'` ...                   |
| Moment, Day.js       | `'DD/MM/YYYY'`             | `'L'`, `'LL'`, `'LLL'`, `'LT'`, `'LTS'` ...                 |
| Luxon `toFormat`     | `'dd LLL yyyy'`            | `toLocaleString(DateTime.DATE_SHORT)`                       |

A pattern is fixed when it has two or more date or time fields (`d`, `M`, `y`, `H`, `h`, `m`, ...) in an order
the developer chose. A single field (`'MMMM'`, `'EEEE'`, `'yyyy'`) is allowed, and so are ISO 8601 machine
formats (`yyyy-MM-dd`, `yyyy-MM-dd'T'HH:mm:ssXXX`, `YYYY-MM-DD`). Text that is not a pattern (`'Hello %s'`) is
ignored.

The rule checks every string argument of calls to `format`, `formatDate`, `toFormat` and `formatInTimeZone`
(with or without a receiver: `dayjs(d).format(…)`), and the arguments of the Angular pipes `date`,
`amDateFormat` (ngx-moment) and `dfnsFormat` (ngx-date-fns).

Examples of **incorrect** code:

```ts
format(date, "dd/MM/yyyy", { locale });
dayjs(date).format("DD.MM.YYYY HH:mm");
formatDate(value, "MMMM d, y", this.localeId);
```

```html
<span>{{ order.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
```

Examples of **correct** code:

```ts
format(date, "P", { locale });
dayjs(date).format("L LT");
formatDate(value, "longDate", this.localeId);
format(date, "yyyy-MM-dd"); // ISO 8601, for an API or <input type="date">
```

```html
<span>{{ order.createdAt | date: 'short' }}</span>
```

## Options

```js
{
  "localization/no-hardcoded-date-pattern": ["error", {
    functions: ["format", "formatDate", "toFormat", "formatInTimeZone", "formatDisplayDate"], // replace the list
    pipes: ["date", "amDateFormat", "dfnsFormat"],                                             // replace the list
    allow: ["yyyy-'W'ww"],                                                                     // exact patterns to allow
  }],
}
```
