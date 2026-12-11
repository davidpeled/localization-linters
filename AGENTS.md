# Localization Linters

Monorepo of linting packages that make React and Angular apps localize every user-facing string, date and time.

- `packages/eslint-plugin`: `eslint-plugin-localization`, ESLint flat-config plugin (TypeScript, ESM, npm
  workspace) with `recommended`, `react` and `angular` presets. Design and decisions:
  `docs/architecture/eslint-plugin.md`.

The repo is an Nx workspace: every package has a `project.json` with the same target names (`format-check`,
`lint`, `typecheck`, `build`, `test`, `package`, `bench`), and the root `project.json` (project `workspace`)
holds the repo-wide checks. `npm run affected` runs every check a change reaches; `npx nx run <project>:<target>`
runs one. See CONTRIBUTING.md#nx.

Read the design doc before changing a rule's behavior.

## Layout

| Path                                                         | What                                                                                         |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `packages/eslint-plugin/src/rules/`                          | One file per rule, registered in `src/rules/index.ts`                                        |
| `packages/eslint-plugin/src/configs/recommended.ts`          | Preset rule lists, built from each rule's `meta.docs.recommended` and `frameworks`           |
| `packages/eslint-plugin/src/utils/translation-keys.ts`       | Finds translation keys in TS, JSX and Angular templates; shared by the key rules             |
| `packages/eslint-plugin/src/utils/settings.ts`               | `settings.localization`: translation functions, pipes, components, separators                |
| `packages/eslint-plugin/src/utils/angular-template.ts`       | Types for the `@angular-eslint/template-parser` nodes the rules read                         |
| `packages/eslint-plugin/src/utils/dates.ts`                  | Fixed date pattern detection and `Date` getter detection                                     |
| `packages/eslint-plugin/tests/rules/`                        | One RuleTester suite per rule (TSX tester and Angular template tester)                       |
| `docs/eslint-plugin/rules/`                                  | One doc page per rule                                                                        |
| `packages/eslint-plugin/bench/`                              | Rule benchmark and its baseline                                                              |
| `docs/architecture/`                                         | Design docs                                                                                  |
| `examples/react/storefront/`, `examples/angular/storefront/` | Example apps that must pass every rule (test fixtures)                                       |
| `examples/*/storefront-violations/`                          | One file per rule that breaks it, headed `// expect: localization/<rule>` (or `<!-- … -->`)  |
| `scripts/`                                                   | Repo-level gates: licenses, package size, changelogs, marketplace, CI affected-job selection |
| `nx.json`, `project.json`, `packages/*/project.json`         | Nx workspace: targets, their inputs (what `nx affected` diffs) and caching                   |
| `.claude-plugin/marketplace.json`, `plugins/`                | Claude Code and Copilot plugin marketplace: one setup skill per framework                    |

## Rules when editing this repo

- `npm run check` must pass before you finish: build, package size, changelogs, marketplace, format, lint (zero
  warnings), typecheck, tests with coverage thresholds.
- Add rules with `npm run new-rule <kebab-name>`, then fill in the rule, its tests (valid and invalid cases; TSX
  and, for template rules, Angular) and its doc, and add it to the rules table in `packages/eslint-plugin/README.md`
  and the summary table in the root `README.md`.
- Set `meta.docs.frameworks` only for a rule that applies to one framework; the presets are derived from it.
- Each new rule needs a violation file in the `storefront-violations/src/` of every framework it applies to (the
  examples test checks every rule is covered), and both storefronts must keep passing.
- Rules that read translation keys use `translationKeyListeners` from `src/utils/translation-keys.ts`; never
  match translation calls or pipes in a rule directly, so every key rule agrees on what a key is.
- Template rules type nodes with `src/utils/angular-template.ts` and report with `loc` (template nodes are not
  ESTree nodes). `{{ }}` cannot appear in a rule message: ESLint reads it as a placeholder.
- Every default (translation functions, pipes, components, checked attributes, ignored elements, date functions
  and pipes) must stay overridable through rule options or `settings.localization`.
- Only `translation-key-exists` touches the file system, through its cache; keep other rules free of I/O.
- Re-run `npm run bench` after adding or changing a rule and compare with `packages/eslint-plugin/bench/BASELINE.md`.
- Add a changeset (`npm run changeset`) for any user-facing package change; CI fails a PR that changes a package's
  `published` files (project.json) without one. The package is pre-1.0; the version policy is in
  CONTRIBUTING.md#versioning.
- Do not lower coverage thresholds, the package size budget or the benchmark budget to get a change through; raise
  them only with a stated reason.
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet.
- The examples are not built or type-checked (React, Angular and i18n libraries are not installed); they are
  only linted, by `tests/examples.test.ts`, and are ignored by the repo's own ESLint config.
- Keep the author fields, LICENSE and NOTICE in sync. Author: David (https://github.com/davidpeled).
- Keep secrets out of this repo.
- A target that reads files outside its package (examples, docs) lists them in its `inputs` in `project.json`,
  or `nx affected` skips it when only those files change.

## CI

- `ci.yml`: the `Workspace` job (format, changelogs, marketplace, changeset present, a changelog entry for every
  package whose `published` files change unless the PR has the `no-changelog` label) runs
  `scripts/ci-affected.mjs`, which asks `nx affected` which package jobs the change reaches; those jobs run only
  their affected Nx tasks through `.github/actions/nx`: the ESLint plugin on Node 22 and 24, and the rule
  benchmark. A change to `nx.json` or `ci.yml` runs everything. The `PR checks` job aggregates them for branch
  protection (`.github/rulesets/main.json`); a skipped job passes.
- `security.yml`: npm audit, signatures, license check, dependency review, CodeQL, OSV. See SECURITY.md.
- `release.yml`: Changesets version PR, then npm publish of `eslint-plugin-localization` with provenance (trusted
  publishing, `npm` environment). See CONTRIBUTING.md.

## Rules when editing the AI assistant plugins

- `.claude-plugin/marketplace.json` lists every folder in `plugins/`; each plugin's `.claude-plugin/plugin.json`
  repeats its entry's `name`, `version` and `description`. `npm run check:marketplace` checks this, and
  `claude plugin validate .` checks the schema.
- A skill tells users how to install and configure the package, so when its install steps, presets, settings or
  rule names change, update `plugins/localization-*/skills/*/SKILL.md` in the same PR, and bump the plugin's
  version in both files.
