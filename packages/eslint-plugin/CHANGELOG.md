# eslint-plugin-localization

## 0.1.3

### Patch Changes

- 4e1e21f: Raise the `@typescript-eslint/utils` dependency to `^8.77.0`.

## 0.1.2

### Patch Changes

- 43837ab: Raise the `@typescript-eslint/utils` dependency to `^8.76.0`.

## 0.1.1

### Patch Changes

- 85698a9: Faster rules: listeners now filter in their ESLint selectors (for example `CallExpression[callee.property.name=/^(format|toFormat)$/]`), so ESLint does not call them for nodes they would ignore, and the three translation key rules share the keys they find at each node instead of each extracting them again.

## 0.1.0

### Minor Changes

- Add the first rules: `no-hardcoded-jsx-text` (React), `no-hardcoded-template-text` (Angular), `translation-key-format`, `translation-key-exists`, `require-explicit-locale`, `no-manual-date-formatting` and `no-hardcoded-date-pattern`, in the `recommended`, `react` and `angular` presets, and the opt-in `no-dynamic-translation-keys`. Translation functions, pipes and components are configured through `settings.localization`.
