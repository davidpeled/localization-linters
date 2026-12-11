import { requireExplicitLocale } from "../../src/rules/require-explicit-locale.js";
import { createRuleTester } from "../setup-rule-tester.js";

const ruleTester = createRuleTester();

ruleTester.run("require-explicit-locale", requireExplicitLocale, {
  valid: [
    "new Intl.DateTimeFormat(locale, { dateStyle: 'short' });",
    "new Intl.NumberFormat(i18n.language).format(price);",
    "Intl.DateTimeFormat(locale);",
    "new globalThis.Intl.RelativeTimeFormat(locale);",
    "new Intl.Collator([locale]);",
    "date.toLocaleDateString(locale);",
    "date.toLocaleTimeString(locale, { timeStyle: 'short' });",
    "price.toLocaleString(this.locale, { style: 'currency', currency: 'EUR' });",
    "a.localeCompare(b, locale);",
    "const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;",
    "const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;",
    "Intl.getCanonicalLocales();",
    "new Intl.Segmenter();",
    "new Foo.DateTimeFormat();",
    "new Intl['DateTimeFormat']();",
    "new DateTimeFormat();",
    "date[method]();",
    "date.toISOString();",
    "new window.Intl.NumberFormat(locale);",
    "new a['Intl'].NumberFormat();",
  ],
  invalid: [
    {
      code: "new Intl.DateTimeFormat();",
      errors: [{ messageId: "intl", data: { name: "DateTimeFormat" }, line: 1, column: 1 }],
    },
    {
      code: "new Intl.NumberFormat(undefined, { style: 'percent' });",
      errors: [{ messageId: "intl", data: { name: "NumberFormat" } }],
    },
    { code: "Intl.DateTimeFormat().format(date);", errors: [{ messageId: "intl" }] },
    { code: "new Intl.PluralRules([]);", errors: [{ messageId: "intl" }] },
    { code: "new Intl.RelativeTimeFormat(void 0);", errors: [{ messageId: "intl" }] },
    { code: "new globalThis.Intl.ListFormat();", errors: [{ messageId: "intl" }] },
    { code: "new Intl.Collator().compare(a, b);", errors: [{ messageId: "intl" }] },
    {
      code: "date.toLocaleDateString();",
      errors: [{ messageId: "method", data: { name: "toLocaleDateString" }, column: 6 }],
    },
    {
      code: "date.toLocaleTimeString(undefined, { hour: '2-digit' });",
      errors: [{ messageId: "method", data: { name: "toLocaleTimeString" } }],
    },
    { code: "total.toLocaleString();", errors: [{ messageId: "method" }] },
    { code: "names.sort((a, b) => a.localeCompare(b));", errors: [{ messageId: "method" }] },
  ],
});
