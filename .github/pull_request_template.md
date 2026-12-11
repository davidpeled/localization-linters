## What and why

<!-- What does this PR change, and why? Link the issue if there is one. -->

## Checklist

- [ ] `npm run check` passes locally
- [ ] Changeset added (`npm run changeset`, or `npx changeset add --empty` if nothing ships)
- [ ] Or nothing users would notice ships: `no-changelog` label (CI requires one of these when a package's published files change)
- [ ] New or changed rule: tests (valid and invalid, TSX and, if it reads templates, Angular), doc page, README rules table
- [ ] New or changed rule: a violation file in `examples/react/storefront-violations/` and/or `examples/angular/storefront-violations/`, and both storefronts still pass
- [ ] New or changed rule: `npm run bench` re-run and compared with `packages/eslint-plugin/bench/BASELINE.md`
- [ ] Defaults (functions, pipes, attributes, elements) stay overridable through options or `settings.localization`
