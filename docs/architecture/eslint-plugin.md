# ESLint plugin: design

`eslint-plugin-localization` makes sure a React or Angular app localizes everything a person reads. It covers two
families of mistakes:

- **Text**: words written into JSX or templates instead of coming from translation files, translation keys that
  are sentences instead of identifiers, keys missing from a language file, keys computed at runtime.
- **Dates and times**: dates assembled by hand from `getDate()`/`getMonth()`, fixed patterns such as
  `dd/MM/yyyy`, and `Intl`/`toLocale*` calls that silently use the browser's locale instead of the app's.

## Decisions

- **One package for both frameworks, with a preset per framework.** React and Angular share most of the problem
  (keys, dates, locales in TypeScript), and a single package keeps one release, one changelog and one set of
  settings. `configs.react` and `configs.angular` differ only in the hardcoded-text rule. A rule's
  `meta.docs.frameworks` decides which presets it is in; a rule without it is in all of them.
- **One preset entry covers TypeScript and templates.** Each rule only listens to the node types of its own
  syntax (`JSXText`, `CallExpression`, or template nodes such as `Text`, `BindingPipe`), so the Angular preset needs
  no `files` split. Users keep their own parser setup (angular-eslint already parses `*.html` and extracts inline
  templates); the plugin does not depend on `@angular-eslint/template-parser`.
- **Translation keys are found in one place.** `src/utils/translation-keys.ts` knows the key sources (translation
  functions, components, pipes, template calls) and hands each key to the rule as static or dynamic. The key rules
  cannot disagree about what a key is, and a new library is supported by adding a default, not by touching rules.
- **Libraries are recognized by name, configurable through `settings.localization`.** The defaults cover i18next,
  react-i18next, react-intl, ngx-translate and Transloco. There is no type information or import tracking: matching
  `t(...)` and `*.instant(...)` by name is fast, works without `parserOptions.project`, and is right for how these
  libraries are used. A project with its own wrapper adds its name.
- **Angular's built-in i18n counts as translated.** An element marked `i18n` (or inside one) and an attribute with
  `i18n-<name>` are not reported; neither is content of elements carrying a `translate` or `transloco` directive.
  `i18n` on an element does not cover the attributes of nested elements, as in Angular's extraction.
- **"User-facing" means letters.** Text is reported when it contains a letter in any script (`\p{L}`), so numbers,
  punctuation, symbols and whitespace never are. Attributes are reported only from a list of the ones people read
  or hear (`title`, `alt`, `placeholder`, `label`, `aria-label` ...), never `class`, `id` or `data-*`.
- **Key format by regular expression, default `page.section.label`.** The default rejects natural-language keys
  and single-segment keys. Projects with another convention set their pattern; the rule exists to catch the
  outliers, not to impose one style.
- **Key existence is checked against JSON files, leaves only.** Nested and flat files both work. i18next plural
  suffixes (`_one`, `_other` ...) count as the base key. Namespace prefixes are stripped, not resolved to files.
  A missing or broken file stops the lint run, because silently checking nothing would hide every missing key.
- **Dynamic keys are opt-in.** `t(\`status.${s}\`)`is common and sometimes needed (keys from a CMS), so`no-dynamic-translation-keys` is not in the presets. Teams that run key extraction should turn it on.
- **A locale argument is required, not a specific one.** `require-explicit-locale` cannot know which variable
  holds the active locale, so it only rejects a missing locale and its stand-ins (`undefined`, `void 0`, `[]`).
  `Intl.DateTimeFormat().resolvedOptions()` is allowed: it reads settings, it does not format.
- **A date pattern is "fixed" when it orders two or more fields.** A single field (`'MMMM'`) leaves order to no
  one and is allowed; ISO 8601 formats are machine formats and are allowed; library presets (`shortDate`, `P`,
  `L`) are localized and allowed. Only arguments of known formatting functions and pipes are checked, so ordinary
  strings are never parsed as patterns.
- **Manual formatting needs two getters and some text.** One `getFullYear()` in a copyright line, or
  `getHours() * 60 + getMinutes()`, is arithmetic, not formatting.
- **Everything is configurable** through rule options and `settings.localization`, because each codebase names its
  i18n helpers, pipes and icon components differently.

## How the rules work

- Text rules (`no-hardcoded-jsx-text`, `no-hardcoded-template-text`) visit text and attribute nodes and walk up the
  parents to find ignored elements and `i18n` markers.
- Key rules (`translation-key-format`, `translation-key-exists`, `no-dynamic-translation-keys`) merge the listeners
  from `translationKeyListeners(context, onKey)`.
- `translation-key-exists` reads each translation file once and keeps its keys in a module-level cache keyed by
  path. It checks the file's modification time at most once a second, so a long-running ESLint (an editor) sees
  new keys without paying a `stat` per linted file.
- Date rules (`require-explicit-locale`, `no-manual-date-formatting`, `no-hardcoded-date-pattern`) look at single
  call, template literal and `+` expressions; `no-hardcoded-date-pattern` also reads Angular `BindingPipe` nodes.

No rule needs type information.

## Limits

- Strings built in TypeScript and shown later (`snackBar.open("Saved")`, `toast("Saved")`) are not checked yet.
- String literals inside template expressions other than a plain interpolation or binding
  (`{{ ok ? 'Yes' : 'No' }}`) are not reported.
- `toLocaleString()` is reported on any value, and a variable holding `undefined` passed as the locale is not:
  without types the rule cannot tell.
- Keys that are never used, and placeholders that differ between languages, need a whole-project view and are out
  of scope for single-file rules.

## Performance

Rules cost a few microseconds per node they look at; the hottest are the key rules, which run on every call
expression. See `packages/eslint-plugin/bench/BASELINE.md`; CI fails above 5 ms of rule time per 1,000 lines.

## Testing

Each rule has a RuleTester suite with valid and invalid cases, for TSX and, where it applies, Angular templates
parsed with `@angular-eslint/template-parser`. `tests/plugin.test.ts` checks every registered rule has a doc, a
test and a README row, and that the presets split the rules by framework. `tests/examples.test.ts` lints the React
and Angular storefronts (no problems) and their violation files (exactly the expected rules). Coverage thresholds
are enforced in `npm run check`.
