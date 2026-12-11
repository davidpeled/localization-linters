import { noHardcodedJsxText } from "../../src/rules/no-hardcoded-jsx-text.js";
import { createRuleTester } from "../setup-rule-tester.js";

const ruleTester = createRuleTester();

ruleTester.run("no-hardcoded-jsx-text", noHardcodedJsxText, {
  valid: [
    'const a = <p>{t("home.title")}</p>;',
    "const a = <p>{count} / {total}</p>;",
    "const a = <p>&copy; 2026 - 42%</p>;",
    "const a = <p>   </p>;",
    'const a = <img alt={t("home.logo")} src="/logo.png" />;',
    'const a = <div className="card" id="main" role="button" data-testid="x" />;',
    'const a = <Trans i18nKey="home.welcome">Welcome, <b>{name}</b></Trans>;',
    "const a = <code>npm install</code>;",
    "const a = <pre><span>const a = 1;</span></pre>;",
    "const a = <style>{`.a { color: red; }`}</style>;",
    'const a = <input placeholder={t("search.placeholder")} />;',
    'const a = <p title={`${t("a.b")}`} />;',
    'const label = "not rendered";',
    'const a = <Comp render={() => "x"} />;',
    { code: "const a = <p>ACME</p>;", options: [{ ignorePattern: "^ACME$" }] },
    { code: 'const a = <input placeholder="Search" />;', options: [{ attributes: ["title"] }] },
    { code: "const a = <Brand>ACME Corp</Brand>;", options: [{ extraIgnoreElements: ["Brand"] }] },
    {
      code: "const a = <T k='x'>Default</T>;",
      settings: { localization: { translationComponents: { T: "k" } } },
    },
  ],
  invalid: [
    {
      code: "const a = <p>Hello</p>;",
      errors: [{ messageId: "text", data: { text: "Hello" }, line: 1, column: 14 }],
    },
    {
      code: "const a = <>Hello {name}</>;",
      errors: [{ messageId: "text", data: { text: "Hello" } }],
    },
    {
      code: 'const a = <p>{"Hello there"}</p>;',
      errors: [{ messageId: "text", data: { text: "Hello there" } }],
    },
    {
      code: "const a = <p>{`Hello there`}</p>;",
      errors: [{ messageId: "text", data: { text: "Hello there" } }],
    },
    {
      code: 'const a = <button title="Save changes">{t("actions.save")}</button>;',
      errors: [{ messageId: "attribute", data: { attribute: "title", text: "Save changes" } }],
    },
    {
      code: 'const a = <input aria-label={"Search"} />;',
      errors: [{ messageId: "attribute", data: { attribute: "aria-label", text: "Search" } }],
    },
    {
      code: "const a = <Layout.Header>Dashboard</Layout.Header>;",
      errors: [{ messageId: "text", data: { text: "Dashboard" } }],
    },
    {
      code: "const a = <svg:text>Label</svg:text>;",
      errors: [{ messageId: "text" }],
    },
    {
      code: "const a = <p>Ünïcödé text that is longer than forty characters for sure</p>;",
      errors: [{ messageId: "text", data: { text: "Ünïcödé text that is longer than forty …" } }],
    },
    {
      code: 'const a = <input data-tooltip="Close dialog" />;',
      options: [{ extraAttributes: ["data-tooltip"] }],
      errors: [{ messageId: "attribute" }],
    },
    {
      code: "const a = <code>npm install</code>;",
      options: [{ ignoreElements: ["pre"] }],
      errors: [{ messageId: "text" }],
    },
  ],
});
