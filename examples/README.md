# Examples

Examples are grouped by framework. Each one is a small storefront that passes every rule of
`eslint-plugin-localization`, plus a violations folder with one file per rule that breaks it on purpose.

| Folder                                                            | What                                                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`react/storefront/`](react/storefront)                           | React + react-i18next app: `t()`, `<Trans>`, `Intl` with the active language |
| [`react/storefront-violations/`](react/storefront-violations)     | One file per rule, headed `// expect: localization/<rule>`                   |
| [`angular/storefront/`](angular/storefront)                       | Angular + ngx-translate app: `translate` pipe, `i18n`, `date` pipe presets   |
| [`angular/storefront-violations/`](angular/storefront-violations) | One file per rule, headed `<!-- expect: localization/<rule> -->` or `//`     |

They are test fixtures: `packages/eslint-plugin/tests/examples.test.ts` lints each storefront with the
framework's preset (plus the opt-in `no-dynamic-translation-keys`, and `translation-key-exists` reading the
storefront's translation files) and expects zero problems, then lints each violation file and expects exactly
the rules named in its `expect` comment.

The apps are not built or type-checked: React, Angular and the i18n libraries are not installed in this repo.
Copy a file into a real project to try it.
