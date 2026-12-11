# localization/no-hardcoded-jsx-text

Disallow user-facing text written directly in JSX; render it through a translation key.

**React.** In the `react` preset.

## Rule details

Text typed straight into JSX ships in one language. Every word a person reads, including the text of
`title`, `alt`, `placeholder` and `aria-*` attributes that screen readers announce, has to come from the
translation files.

The rule reports:

- JSX text that contains a letter in any script (`<p>Save</p>`, `<p>שמור</p>`);
- string literals rendered as children (`<p>{"Save"}</p>`, ``<p>{`Save`}</p>``);
- string values of user-facing attributes (`title`, `alt`, `placeholder`, `label`, `aria-label`,
  `aria-description`, `aria-placeholder`, `aria-roledescription`, `aria-valuetext`).

Text with no letters (numbers, punctuation, `&copy;`, whitespace) is fine. The content of `<code>`, `<pre>`,
`<kbd>`, `<samp>`, `<script>`, `<style>` and of translation components (`<Trans>`, `<FormattedMessage>`: their
children are default text) is skipped.

Examples of **incorrect** code:

```tsx
<h1>Welcome back</h1>
<p>Hello {user.name}</p>
<button title="Save changes">{t("actions.save")}</button>
<input placeholder="Search" />
<img alt="Company logo" src={logo} />
```

Examples of **correct** code:

```tsx
<h1>{t("home.welcomeBack")}</h1>
<p>{t("home.greeting", { name: user.name })}</p>
<button title={t("actions.saveHint")}>{t("actions.save")}</button>
<input placeholder={t("search.placeholder")} />
<Trans i18nKey="home.terms">
  I accept the <a href="/terms">terms</a>
</Trans>
<code>npm install</code>
```

## Options

```js
{
  "localization/no-hardcoded-jsx-text": ["error", {
    attributes: ["title", "alt"],        // replace the checked attributes
    extraAttributes: ["data-tooltip"],   // or add to them
    ignoreElements: ["code"],            // replace the skipped elements
    extraIgnoreElements: ["Brand"],      // or add to them
    ignorePattern: "^(ACME|GitHub)$",    // text to allow, e.g. brand names (tested on the trimmed text)
  }],
}
```

Translation components come from `settings.localization.translationComponents` and are always skipped.
