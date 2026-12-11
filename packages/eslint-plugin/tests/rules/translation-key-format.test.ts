import {
  DEFAULT_KEY_PATTERN as pattern,
  translationKeyFormat,
} from "../../src/rules/translation-key-format.js";
import { createRuleTester, createTemplateRuleTester } from "../setup-rule-tester.js";

const ruleTester = createRuleTester();

ruleTester.run("translation-key-format", translationKeyFormat, {
  valid: [
    't("home.title");',
    "t(`home.title`);",
    'i18n.t("checkout.payment.cardNumber");',
    'this.translate.instant("nav.sign_out");',
    'translateService.get("nav.signIn");',
    'intl.formatMessage({ id: "home.welcome" });',
    'formatMessage({ "id": "home.welcome" });',
    't("common:actions.save");',
    "t(dynamicKey);",
    "t(...args);",
    "t();",
    'formatMessage({ defaultMessage: "x" });',
    'map.get("Not a key");',
    'other("Not a key");',
    'obj[name]("Not a key");',
    'a.b.c.instant("deep.key.ok");',
    'const a = <Trans i18nKey="home.welcome" />;',
    'const a = <FormattedMessage id="home.welcome" />;',
    "const a = <Trans i18nKey={key} />;",
    "const a = <Trans i18nKey={} />;",
    "const a = <Trans />;",
    'const a = <Other i18nKey="Not a key" />;',
    { code: 't("HOME_TITLE");', options: [{ pattern: "^[A-Z_]+$" }] },
    {
      code: 'tr("home.title");',
      settings: { localization: { translationFunctions: ["tr"] } },
    },
    {
      code: 't("a:b:c.d");',
      settings: { localization: { nsSeparator: false } },
      options: [{ pattern: "^[a-z:.]+$" }],
    },
  ],
  invalid: [
    {
      code: 't("Save changes");',
      errors: [{ messageId: "format", data: { key: "Save changes", pattern }, line: 1, column: 3 }],
    },
    { code: 't("title");', errors: [{ messageId: "format" }] },
    { code: 'i18n.t("Home.Title");', errors: [{ messageId: "format" }] },
    { code: 'this.translate.instant("Welcome back!");', errors: [{ messageId: "format" }] },
    { code: 'intl.formatMessage({ id: "Welcome" });', errors: [{ messageId: "format" }] },
    {
      code: 't("common:Save");',
      errors: [{ messageId: "format", data: { key: "common:Save", pattern } }],
    },
    { code: 'const a = <Trans i18nKey="Welcome" />;', errors: [{ messageId: "format" }] },
    { code: 'const a = <FormattedMessage id={"Welcome"} />;', errors: [{ messageId: "format" }] },
    {
      code: 'tr("Save");',
      settings: { localization: { extraTranslationFunctions: ["tr"] } },
      errors: [{ messageId: "format" }],
    },
    {
      code: 't("home.title");',
      options: [{ pattern: "^[A-Z_]+$" }],
      errors: [{ messageId: "format" }],
    },
  ],
});

const templateTester = createTemplateRuleTester();

templateTester.run("translation-key-format (templates)", translationKeyFormat, {
  valid: [
    "<p>{{ 'home.title' | translate }}</p>",
    "<p>{{ 'home.title' | transloco }}</p>",
    "<ng-container *transloco=\"let t\"><p>{{ t('home.title') }}</p></ng-container>",
    "<p>{{ item.label | translate }}</p>",
    "<p>{{ 'Hello' | uppercase }}</p>",
    "<p>{{ format('Hello') }}</p>",
    "<p>{{ a.b('Hello') }}</p>",
    "<p>{{ t?.('home.title') }}</p>",
  ],
  invalid: [
    {
      code: "<p>{{ 'Home title' | translate }}</p>",
      errors: [{ messageId: "format", data: { key: "Home title", pattern }, line: 1, column: 7 }],
    },
    {
      code: "<ng-container *transloco=\"let t\"><p>{{ t('Title') }}</p></ng-container>",
      errors: [{ messageId: "format" }],
    },
    {
      code: "<img [alt]=\"'Logo' | translate\" />",
      errors: [{ messageId: "format" }],
    },
  ],
});
