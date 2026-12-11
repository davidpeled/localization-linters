import { describe, expect, it } from "vitest";
import { noHardcodedDatePattern } from "../../src/rules/no-hardcoded-date-pattern.js";
import { isFixedDatePattern } from "../../src/utils/dates.js";
import { createRuleTester, createTemplateRuleTester } from "../setup-rule-tester.js";

const ruleTester = createRuleTester();

ruleTester.run("no-hardcoded-date-pattern", noHardcodedDatePattern, {
  valid: [
    "format(date, 'P');",
    "format(date, 'PPpp', { locale });",
    "formatDate(value, 'shortDate', locale);",
    "dayjs(date).format('L');",
    "moment(date).format('LLL');",
    "DateTime.now().toFormat(pattern);",
    "format(date, 'yyyy-MM-dd');",
    "format(date, \"yyyy-MM-dd'T'HH:mm:ssXXX\");",
    "dayjs(date).format('YYYY-MM-DD[T]HH:mm:ss[Z]');",
    "format(date, 'MMMM');",
    "format(date, 'EEEE');",
    "format('Hello %s', name);",
    "format(date, 'Hello world');",
    "formatCurrency(1, 'dd/MM/yyyy');",
    "obj[name]('dd/MM/yyyy');",
    "(() => format)()('dd/MM/yyyy');",
    { code: "format(date, 'dd.MM.yyyy');", options: [{ allow: ["dd.MM.yyyy"] }] },
    { code: "format(date, 'dd/MM/yyyy');", options: [{ functions: ["formatDate"] }] },
  ],
  invalid: [
    {
      code: "format(date, 'dd/MM/yyyy');",
      errors: [{ messageId: "pattern", data: { pattern: "dd/MM/yyyy" }, line: 1, column: 14 }],
    },
    { code: "format(date, 'MMMM d, yyyy');", errors: [{ messageId: "pattern" }] },
    { code: "formatDate(value, 'HH:mm', locale);", errors: [{ messageId: "pattern" }] },
    { code: "dayjs(date).format('DD/MM/YYYY');", errors: [{ messageId: "pattern" }] },
    { code: "moment(date).format('Do MMMM YYYY');", errors: [{ messageId: "pattern" }] },
    { code: "DateTime.now().toFormat('dd LLL yyyy');", errors: [{ messageId: "pattern" }] },
    { code: "formatInTimeZone(date, tz, 'h:mm a');", errors: [{ messageId: "pattern" }] },
    { code: "format(date, \"EEEE, d 'de' MMMM\");", errors: [{ messageId: "pattern" }] },
    { code: "format(date, `MM/dd`);", errors: [{ messageId: "pattern" }] },
    {
      code: "toDisplay(date, 'dd/MM/yyyy');",
      options: [{ functions: ["toDisplay"] }],
      errors: [{ messageId: "pattern" }],
    },
  ],
});

createTemplateRuleTester().run("no-hardcoded-date-pattern (templates)", noHardcodedDatePattern, {
  valid: [
    "<p>{{ when | date: 'shortDate' }}</p>",
    "<p>{{ when | date }}</p>",
    "<p>{{ when | date: format }}</p>",
    "<p>{{ when | date: 'mediumDate' : 'UTC' }}</p>",
    "<p>{{ name | slice: 'dd/MM/yyyy' }}</p>",
    "<p>{{ when | amDateFormat: 'LL' }}</p>",
  ],
  invalid: [
    {
      code: "<p>{{ when | date: 'dd/MM/yyyy' }}</p>",
      errors: [{ messageId: "pattern", data: { pattern: "dd/MM/yyyy" }, line: 1, column: 20 }],
    },
    { code: "<p>{{ when | date: 'HH:mm' : 'UTC' }}</p>", errors: [{ messageId: "pattern" }] },
    { code: "<p>{{ when | amDateFormat: 'DD.MM.YYYY' }}</p>", errors: [{ messageId: "pattern" }] },
    {
      code: "<p>{{ when | myDate: 'dd/MM' }}</p>",
      options: [{ pipes: ["myDate"] }],
      errors: [{ messageId: "pattern" }],
    },
  ],
});

describe("isFixedDatePattern", () => {
  it.each([
    ["dd/MM/yyyy", true],
    ["%d/%m/%Y", true],
    ["%Y-%m-%d", false],
    ["Do MMM", true],
    ["fullDate", false],
    ["LTS", false],
    ["yyyy", false],
    ["d 'of' MMMM", true],
    ["[Today at] HH:mm", true],
    ["a", false],
    ["dd Hello MM", false],
    ["", false],
  ])("%s → %s", (format, expected) => {
    expect(isFixedDatePattern(format)).toBe(expected);
  });
});
