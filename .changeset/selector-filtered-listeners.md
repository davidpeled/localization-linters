---
"eslint-plugin-localization": patch
---

Faster rules: listeners now filter in their ESLint selectors (for example `CallExpression[callee.property.name=/^(format|toFormat)$/]`), so ESLint does not call them for nodes they would ignore, and the three translation key rules share the keys they find at each node instead of each extracting them again.
