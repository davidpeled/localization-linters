import { noHardcodedTemplateText } from "../../src/rules/no-hardcoded-template-text.js";
import { createTemplateRuleTester } from "../setup-rule-tester.js";

const ruleTester = createTemplateRuleTester();

ruleTester.run("no-hardcoded-template-text", noHardcodedTemplateText, {
  valid: [
    "<p>{{ 'home.title' | translate }}</p>",
    "<p i18n>Hello</p>",
    "<p i18n>Hello <b>world</b> {{ name }}</p>",
    '<p i18n="@@home.greeting">Hello</p>',
    "<p translate>home.title</p>",
    "<p [translate]=\"'home.title'\"></p>",
    "<ng-container *transloco=\"let t\"><p>{{ t('home.title') }}</p></ng-container>",
    "<p>{{ count }} / {{ total }}</p>",
    "<p>&copy; 2026 - 42 %</p>",
    "<mat-icon>home</mat-icon>",
    "<code>npm install</code>",
    "<pre><span>const a = 1;</span></pre>",
    '<input placeholder="Search" i18n-placeholder />',
    "<img [alt]=\"'home.logo' | translate\" />",
    '<div class="card {{ theme }}" id="main" role="button"></div>',
    '<input type="text" name="email" />',
    "<p>{{ ready ? 'a' : 'b' }}</p>",
    "<p ngNonBindable>{{ not.bound }}</p>",
    '<p *ngFor="let item of items">{{ item.name }}</p>',
    { code: "<p>ACME</p>", options: [{ ignorePattern: "^ACME$" }] },
    { code: '<input placeholder="Search" />', options: [{ attributes: ["title"] }] },
    {
      code: "<brand-name>ACME Corp</brand-name>",
      options: [{ extraIgnoreElements: ["brand-name"] }],
    },
    { code: "<p data-i18n>Hello</p>", options: [{ translatedAttributes: ["data-i18n"] }] },
    "@if (user) { <span>{{ 'nav.signOut' | translate }}</span> }",
  ],
  invalid: [
    {
      code: "<p>Hello</p>",
      errors: [{ messageId: "text", data: { text: "Hello" }, line: 1, column: 4 }],
    },
    {
      code: "<p>Hello {{ name }}</p>",
      errors: [{ messageId: "text", data: { text: "Hello" } }],
    },
    {
      code: "<p>{{ 'Hello there' }}</p>",
      errors: [{ messageId: "literal", data: { text: "Hello there" } }],
    },
    {
      code: "<button title=\"Save changes\">{{ 'actions.save' | translate }}</button>",
      errors: [{ messageId: "attribute", data: { attribute: "title", text: "Save changes" } }],
    },
    {
      code: '<input placeholder="Search" i18n />',
      errors: [{ messageId: "attribute", data: { attribute: "placeholder", text: "Search" } }],
    },
    {
      code: "<img [alt]=\"'Company logo'\" />",
      errors: [{ messageId: "literal", data: { text: "Company logo" } }],
    },
    {
      code: '<img alt="Logo of {{ company }}" />',
      errors: [{ messageId: "attribute", data: { attribute: "alt", text: "Logo of" } }],
    },
    {
      code: "@if (user) { <span>Sign out</span> }",
      errors: [{ messageId: "text", data: { text: "Sign out" } }],
    },
    {
      code: '<p *ngIf="ready">Ready</p>',
      errors: [{ messageId: "text", data: { text: "Ready" } }],
    },
    {
      code: "<ng-template><p>Später</p></ng-template>",
      errors: [{ messageId: "text", data: { text: "Später" } }],
    },
    {
      code: "<p>שלום</p>",
      errors: [{ messageId: "text", data: { text: "שלום" } }],
    },
    {
      code: '<p i18n>Click <a title="Opens a new tab">here</a></p>',
      errors: [{ messageId: "attribute", data: { attribute: "title", text: "Opens a new tab" } }],
    },
    {
      code: '<input placeholder="Search" />',
      options: [{ attributes: ["placeholder"] }],
      errors: [{ messageId: "attribute" }],
    },
    {
      code: '<p aria-label="Close" data-tooltip="Close dialog"></p>',
      options: [{ extraAttributes: ["data-tooltip"] }],
      errors: [
        { messageId: "attribute", data: { attribute: "aria-label", text: "Close" } },
        { messageId: "attribute", data: { attribute: "data-tooltip", text: "Close dialog" } },
      ],
    },
    {
      code: "<mat-icon>home</mat-icon>",
      options: [{ ignoreElements: ["code"] }],
      errors: [{ messageId: "text" }],
    },
  ],
});
