import { noDynamicTranslationKeys } from "../../src/rules/no-dynamic-translation-keys.js";
import { createRuleTester, createTemplateRuleTester } from "../setup-rule-tester.js";

const ruleTester = createRuleTester();

ruleTester.run("no-dynamic-translation-keys", noDynamicTranslationKeys, {
  valid: [
    't("home.title");',
    "t(`home.title`);",
    'intl.formatMessage({ id: "home.welcome" });',
    'const a = <Trans i18nKey="home.welcome" />;',
    "other(key);",
    "t();",
  ],
  invalid: [
    { code: "t(key);", errors: [{ messageId: "dynamic", data: { source: "key" } }] },
    {
      code: "t(`home.${page}`);",
      errors: [{ messageId: "dynamic", data: { source: "`home.${page}`" } }],
    },
    { code: 't("home." + page);', errors: [{ messageId: "dynamic" }] },
    { code: "this.translate.instant(labels[status]);", errors: [{ messageId: "dynamic" }] },
    { code: "intl.formatMessage({ id: messageId });", errors: [{ messageId: "dynamic" }] },
    { code: "const a = <Trans i18nKey={key} />;", errors: [{ messageId: "dynamic" }] },
  ],
});

createTemplateRuleTester().run(
  "no-dynamic-translation-keys (templates)",
  noDynamicTranslationKeys,
  {
    valid: ["<p>{{ 'home.title' | translate }}</p>", "<p>{{ item.label | uppercase }}</p>"],
    invalid: [
      {
        code: "<p>{{ item.labelKey | translate }}</p>",
        errors: [{ messageId: "dynamic", data: { source: "item.labelKey" } }],
      },
      {
        code: '<ng-container *transloco="let t"><p>{{ t(key) }}</p></ng-container>',
        errors: [{ messageId: "dynamic" }],
      },
    ],
  },
);
