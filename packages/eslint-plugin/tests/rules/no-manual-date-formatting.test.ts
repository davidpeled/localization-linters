import { noManualDateFormatting } from "../../src/rules/no-manual-date-formatting.js";
import { createRuleTester } from "../setup-rule-tester.js";

const ruleTester = createRuleTester();

ruleTester.run("no-manual-date-formatting", noManualDateFormatting, {
  valid: [
    "formatter.format(date);",
    "date.toISOString();",
    "date.toString(16);",
    "date.toUTCString(arg);",
    "const year = `© ${date.getFullYear()} ACME`;",
    "const next = date.getMonth() + 1;",
    "const total = date.getHours() * 60 + date.getMinutes();",
    "const key = `${a}-${b}`;",
    "const parts = [date.getDate()].join('/');",
    "const parts = [a, b].join('/');",
    "list.join(', ');",
    "const m = date.getMonth() + date.getDate();",
    "const s = 'a' + b;",
    "const s = sql`SELECT ${d.getDate()}, ${d.getMonth()}`;",
    "obj[method]();",
  ],
  invalid: [
    {
      code: "date.toDateString();",
      errors: [{ messageId: "fixedMethod", data: { name: "toDateString" }, column: 6 }],
    },
    { code: "new Date().toTimeString();", errors: [{ messageId: "fixedMethod" }] },
    { code: "date.toUTCString();", errors: [{ messageId: "fixedMethod" }] },
    { code: "date.toGMTString();", errors: [{ messageId: "fixedMethod" }] },
    {
      code: "const s = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;",
      errors: [{ messageId: "assembled", column: 11 }],
    },
    {
      code: "const s = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;",
      errors: [{ messageId: "assembled" }],
    },
    {
      code: "const s = d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();",
      errors: [{ messageId: "assembled" }],
    },
    {
      code: "const s = 'Updated ' + `${d?.getUTCHours()}:${pad(d!.getUTCMinutes())}`;",
      errors: [{ messageId: "assembled" }],
    },
    {
      code: "const s = [d.getDate(), d.getMonth() + 1, d.getFullYear()].join('.');",
      errors: [{ messageId: "assembled" }],
    },
    {
      code: "const s = `${d.getHours() > 12 ? d.getHours() - 12 : d.getHours()}:${(d.getMinutes() as number)}`;",
      errors: [{ messageId: "assembled" }],
    },
  ],
});
