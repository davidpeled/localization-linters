# localization/no-hardcoded-template-text

Disallow user-facing text in Angular templates that is not marked with `i18n` or translated through a pipe.

**Angular.** In the `angular` preset. Runs on files parsed with `@angular-eslint/template-parser` (`*.html`, and
inline templates when angular-eslint's processor is set up).

## Rule details

Text typed into a template ships in one language. Angular has two common ways to translate it, and the rule
accepts both:

- **Built-in i18n**: mark the element with `i18n` (and attributes with `i18n-<name>`), then extract with
  `ng extract-i18n`.
- **Runtime libraries** (ngx-translate, Transloco): render a key through a pipe (`{{ 'home.title' | translate }}`),
  a call (`t('home.title')` in `*transloco`), or a directive (`<p translate>home.title</p>`, `<p transloco="…">`).

The rule reports:

- text nodes that contain a letter, including the text around interpolations (`Hello {{ name }}`);
- string literals rendered as-is (`{{ 'Hello' }}`, `[title]="'Hello'"`);
- user-facing attributes (`title`, `alt`, `placeholder`, `label`, `aria-label`, `aria-description`,
  `aria-placeholder`, `aria-roledescription`, `aria-valuetext`) with a static value and no `i18n-<name>`.

Content inside an element marked `i18n` (or one of its descendants), inside an element with a
`translate`, `transloco` or `ngNonBindable` attribute, and inside `<code>`, `<pre>`, `<kbd>`, `<samp>`,
`<script>`, `<style>` and `<mat-icon>` (icon ligatures) is skipped. An `i18n` marker on an element does not
cover the attributes of the elements inside it: those need their own `i18n-<name>`.

Examples of **incorrect** code:

```html
<h1>Welcome back</h1>
<p>Hello {{ user.name }}</p>
<p>{{ 'Ready' }}</p>
<button title="Save changes">{{ 'actions.save' | translate }}</button>
<input placeholder="Search" i18n />
```

Examples of **correct** code:

```html
<h1 i18n>Welcome back</h1>
<p>{{ 'home.greeting' | translate: { name: user.name } }}</p>
<button title="Save changes" i18n-title>{{ 'actions.save' | translate }}</button>
<input [placeholder]="'search.placeholder' | translate" />
<ng-container *transloco="let t"><p>{{ t('home.title') }}</p></ng-container>
<p translate>home.title</p>
<mat-icon>home</mat-icon>
```

## Options

```js
{
  "localization/no-hardcoded-template-text": ["error", {
    attributes: ["title", "alt"],             // replace the checked attributes
    extraAttributes: ["matTooltip"],          // or add to them
    ignoreElements: ["code"],                 // replace the skipped elements
    extraIgnoreElements: ["app-brand"],       // or add to them
    translatedAttributes: ["translate"],      // attributes that mark an element's content as translated
    ignorePattern: "^(ACME|GitHub)$",         // text to allow (tested on the trimmed text)
  }],
}
```

## Limits

String literals inside other expressions (`{{ ok ? 'Yes' : 'No' }}`) are not reported; move them to keys.
