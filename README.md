# Localization Linters

[![CI](https://github.com/davidpeled/localization-linters/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/davidpeled/localization-linters/actions/workflows/ci.yml)
[![Security](https://github.com/davidpeled/localization-linters/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/davidpeled/localization-linters/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A monorepo of linting packages that make **React** and **Angular** apps localize everything a person reads:
no hardcoded text, translation keys that follow one format and exist in every language file, and dates and
times that are never formatted by hand, with a fixed pattern, or in the browser's default locale.

| Package                                                | Frameworks     | Version                                                                                                                     | Changelog                                        | Description                   |
| ------------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------- |
| [`eslint-plugin-localization`](packages/eslint-plugin) | React, Angular | [![npm](https://img.shields.io/npm/v/eslint-plugin-localization)](https://www.npmjs.com/package/eslint-plugin-localization) | [CHANGELOG](packages/eslint-plugin/CHANGELOG.md) | ESLint plugin with l10n rules |

The package is **pre-1.0** (0.x). Until 1.0, a minor version may change what a rule reports or rename a
setting, and the changelog says so; a patch version only fixes bugs. Rule names do not change. See
[CONTRIBUTING.md](CONTRIBUTING.md#versioning).

## What it checks

| Rule                                                                                              | React | Angular | Catches                                                        |
| ------------------------------------------------------------------------------------------------- | :---: | :-----: | -------------------------------------------------------------- |
| [`no-hardcoded-jsx-text`](docs/eslint-plugin/rules/no-hardcoded-jsx-text.md)                      |   ✓   |         | `<h1>Welcome</h1>`, `<input placeholder="Search" />`           |
| [`no-hardcoded-template-text`](docs/eslint-plugin/rules/no-hardcoded-template-text.md)            |       |    ✓    | `<h1>Welcome</h1>` without `i18n` or `\| translate`            |
| [`translation-key-format`](docs/eslint-plugin/rules/translation-key-format.md)                    |   ✓   |    ✓    | `t("Save changes")`: the English text as the key               |
| [`translation-key-exists`](docs/eslint-plugin/rules/translation-key-exists.md)                    |   ✓   |    ✓    | `t("cart.discount")` with no `cart.discount` in `fr.json`      |
| [`no-dynamic-translation-keys`](docs/eslint-plugin/rules/no-dynamic-translation-keys.md) (opt-in) |   ✓   |    ✓    | ``t(`status.${s}`)``: keys no tool can see                     |
| [`require-explicit-locale`](docs/eslint-plugin/rules/require-explicit-locale.md)                  |   ✓   |    ✓    | `date.toLocaleDateString()`, `new Intl.NumberFormat()`         |
| [`no-manual-date-formatting`](docs/eslint-plugin/rules/no-manual-date-formatting.md)              |   ✓   |    ✓    | `` `${d.getDate()}/${d.getMonth() + 1}` ``, `d.toDateString()` |
| [`no-hardcoded-date-pattern`](docs/eslint-plugin/rules/no-hardcoded-date-pattern.md)              |   ✓   |    ✓    | `format(d, "dd/MM/yyyy")`, `{{ d \| date: 'dd/MM/yyyy' }}`     |

Setup for each framework: [packages/eslint-plugin/README.md](packages/eslint-plugin/README.md#usage).

## AI assistant plugins

This repository is also a plugin marketplace for [Claude Code](https://code.claude.com/docs/en/discover-plugins)
and [GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing).
Each plugin has a skill that installs the linter in your project, maps your i18n library and translation files
to its settings and sets the severity you choose. It recommends **error**, so untranslated text fails the lint
run; pick warn instead to adopt the rules step by step.

| Plugin                 | Skill                        | Sets up                                                                    |
| ---------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| `localization-react`   | `setup-localization-react`   | `eslint-plugin-localization` with the `react` preset (`error` or `warn`)   |
| `localization-angular` | `setup-localization-angular` | `eslint-plugin-localization` with the `angular` preset (`error` or `warn`) |

**Claude Code.** Add the marketplace once, then install the plugin you need:

```sh
/plugin marketplace add davidpeled/localization-linters
/plugin install localization-react@localization-linters
/plugin install localization-angular@localization-linters
```

The same works from a shell with `claude plugin marketplace add ...` and `claude plugin install ...`. Then ask
"set up the localization linter in this project", or run the skill directly:
`/localization-react:setup-localization-react error`.

To offer the marketplace to everyone working in a repository, add it to that repository's
`.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "localization-linters": {
      "source": { "source": "github", "repo": "davidpeled/localization-linters" }
    }
  },
  "enabledPlugins": { "localization-angular@localization-linters": true }
}
```

**GitHub Copilot CLI.** Copilot reads the same marketplace file:

```sh
copilot plugin marketplace add davidpeled/localization-linters
copilot plugin install localization-react@localization-linters
```

**GitHub Copilot in VS Code.** Run **Chat: Manage Plugin Marketplaces** from the Command Palette, choose
**Add Marketplace...** and enter `davidpeled/localization-linters`. Then open the chat customizations, search for
`localization` and install the plugin you need.

The marketplace is `.claude-plugin/marketplace.json` and the plugins are in [`plugins/`](plugins);
`npm run check:marketplace` checks that they agree.

## Requirements

- Node.js 22.18+ (the current LTS is recommended; `.nvmrc` points nvm/fnm at it)
- npm 10+ (ships with Node)

## Getting started

```sh
npm install
npm run check   # build, package size, format, lint, typecheck, tests + coverage
```

The repo is an [Nx](https://nx.dev) workspace: each package is an Nx project (`project.json`) with the same
targets (`format-check`, `lint`, `typecheck`, `build`, `test`, `package`, `bench`). `npx nx affected -t test`
runs only the tests a change reaches, and results are cached locally. See [CONTRIBUTING.md](CONTRIBUTING.md#nx).

## Scripts

| Command                     | What it does                                             |
| --------------------------- | -------------------------------------------------------- |
| `npm run build`             | Build the ESLint plugin to `dist/`                       |
| `npm run test`              | Run the ESLint plugin's tests with coverage (Vitest)     |
| `npm run typecheck`         | Type-check the ESLint plugin                             |
| `npm run lint` / `lint:fix` | Lint the repo's TypeScript and scripts                   |
| `npm run affected`          | Run the checks of every package a change reaches (Nx)    |
| `npm run graph`             | Show the Nx project graph                                |
| `npm run format`            | Format with Prettier                                     |
| `npm run new-rule <name>`   | Scaffold a new ESLint rule (source, test, doc, registry) |
| `npm run bench`             | Benchmark the rules on generated React and Angular code  |
| `npm run audit`             | Check dependencies for known vulnerabilities (CVEs)      |
| `npm run check:licenses`    | Check dependency licenses against the allow-lists        |
| `npm run check:size`        | Check the npm package size budget (after a build)        |
| `npm run check:changelogs`  | Check every package's CHANGELOG.md against its version   |
| `npm run check:marketplace` | Check the AI assistant plugin marketplace and its skills |
| `npm run changeset`         | Record a release note for a package change               |
| `npm run release`           | Build and publish changed packages to npm                |

## Layout

```
docs/
  architecture/      Design docs (eslint-plugin.md)
  eslint-plugin/     ESLint plugin docs (rules/: one page per rule)
examples/
  react/             React + react-i18next storefront that passes every rule, plus one broken file per rule
  angular/           Angular + ngx-translate storefront that passes every rule, plus one broken file per rule
plugins/             Claude Code and GitHub Copilot plugins (one setup skill per framework), listed in .claude-plugin/
packages/
  eslint-plugin/     ESLint plugin (npm workspace)
.changeset/          Versioning and changelogs (Changesets)
.github/workflows/   CI (checks on Node 22 and 24, benchmark), Security (npm audit, dependency review, CodeQL, licenses, OSV), Release (Changesets + npm publish)
```

New packages go in `packages/<name>` and are picked up automatically by the `workspaces` field in the root
`package.json`. Add a reference to the root `tsconfig.json` for each new TypeScript package.

## Releasing

`eslint-plugin-localization` is versioned in `packages/eslint-plugin/package.json`, gets its changelog entries
from changesets (`npm run changeset`) and is released to npm by merging the "chore: version packages" PR. See
[CONTRIBUTING.md](CONTRIBUTING.md#release-process) for the steps and the one-time setup.

## Architecture

The design, how translation keys are found, and the decisions behind each rule are in
[docs/architecture/eslint-plugin.md](docs/architecture/eslint-plugin.md).

## Next goals

What is planned, roughly in order. Pick an unchecked item, open an issue to say you are on it, and
tick it in the PR that finishes it.

### TODO: publish to npm

`eslint-plugin-localization` 0.1.0 is built and tested but **not published yet**.

- [ ] Create the GitHub repository `davidpeled/localization-linters` and push `main`.
- [ ] Do the one-time setup in [CONTRIBUTING.md](CONTRIBUTING.md#one-time-setup-maintainers): workflow
      permissions, the `main` ruleset, the `npm` environment with an `NPM_TOKEN` for the first publish.
- [ ] Push to `main`; the Release workflow publishes 0.1.0 (the version is not on npm yet).
- [ ] Switch npm to trusted publishing and revoke the token.
- [ ] Check that `npm install -D eslint-plugin-localization` works in a fresh Vite React app and a fresh
      Angular app, with the configs from the package README.

### Rules

- [ ] `no-hardcoded-text-in-code`: user-facing strings built in TypeScript (`alert("Saved")`,
      `snackBar.open("Saved")`, `toast.success("Saved")`), with a configurable list of sinks.
- [ ] `translation-key-unused`: keys in the translation files that no code uses (needs a whole-project pass,
      so probably a CLI next to the plugin rather than a rule).
- [ ] `consistent-translation-placeholders`: `t("cart.total", { amount })` passes every `{{placeholder}}` the
      translation uses, in every language.
- [ ] Angular: string literals inside template expressions (`{{ ok ? 'Yes' : 'No' }}`).
- [ ] Number and currency formatting: fixed patterns in `| number: '1.2-2'` and manual `toFixed()` for display.

### More frameworks

- [ ] Vue (`vue-eslint-parser`, `vue-i18n`'s `$t` and `<i18n-t>`), with the same rules where they apply.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, adding rules, CI and the release process.
Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Author

Created and maintained by David ([@davidpeled](https://github.com/davidpeled)). See [AUTHORS.md](AUTHORS.md)
for contributors and [NOTICE](NOTICE) for third-party acknowledgements.

## License

[MIT](LICENSE) © 2026 David
