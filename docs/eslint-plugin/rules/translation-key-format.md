# localization/translation-key-format

Require translation keys to be identifiers in the project's key format, not sentences.

**React and Angular.** In every preset.

## Rule details

A key like `t("Save changes")` uses the English text as the key: fixing a typo in the English text changes the
key and orphans every translation, and two screens that say "Save" can never be translated differently. Keys
should be stable identifiers that say where the text lives.

The default format is dot-separated lower camel case segments, at least two: `home.title`,
`checkout.payment.cardNumber`, `nav.sign_out`. An i18next namespace prefix (`common:actions.save`) is removed
before the check (see `settings.localization.nsSeparator`).

The rule reads keys from every [translation key source](../../../packages/eslint-plugin/README.md#translation-key-sources):
translation functions (`t`, `i18n.t`, `translate.instant`, `intl.formatMessage({ id })` ...), translation
components (`<Trans i18nKey>`, `<FormattedMessage id>`), and in Angular templates translation pipes
(`| translate`, `| transloco`) and calls (`t('…')`). Only keys written as literals are checked; computed keys
are the job of [`no-dynamic-translation-keys`](no-dynamic-translation-keys.md).

Examples of **incorrect** code:

```tsx
t("Save changes");
t("title"); // one segment: says nothing about where it is used
i18n.t("Home.Title");
<Trans i18nKey="Welcome" />;
```

```html
<p>{{ 'Welcome back' | translate }}</p>
```

Examples of **correct** code:

```tsx
t("actions.save");
t("common:home.title");
this.translate.instant("checkout.payment.cardNumber");
<FormattedMessage id="home.welcome" />;
```

```html
<p>{{ 'home.welcomeBack' | translate }}</p>
```

## Options

```js
{
  // A regular expression (as a string, Unicode flag) every key must match, after its namespace is removed.
  "localization/translation-key-format": ["error", { pattern: "^[A-Z][A-Z0-9_]*(\\.[A-Z][A-Z0-9_]*)+$" }],
}
```
