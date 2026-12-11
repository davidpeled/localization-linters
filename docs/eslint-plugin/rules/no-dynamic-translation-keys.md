# localization/no-dynamic-translation-keys

Require translation keys to be string literals, so they can be extracted and checked.

**React and Angular.** Opt-in: not in any preset.

## Rule details

A key built at runtime (`t(\`status.${status}\`)`) is invisible to extraction tools (i18next-parser,
ngx-translate-extract, transloco-keys-manager) and to [`translation-key-exists`](translation-key-exists.md).
When a translation goes missing, nothing notices until a user sees the raw key.

Map each case to a literal key instead, so every key appears in the source. A lookup table of keys
(`t(LABELS[status])`) is still a computed key and is reported.

Examples of **incorrect** code:

```ts
t(`status.${order.status}`);
t("errors." + code);
this.translate.instant(labels[status]);
```

```html
<p>{{ item.labelKey | translate }}</p>
```

Examples of **correct** code:

```ts
switch (order.status) {
  case "pending":
    return t("orders.status.pending");
  case "shipped":
    return t("orders.status.shipped");
}
```

When a key really has to be computed (keys that come from the server, for example), disable the rule for that
line and say why:

```ts
// eslint-disable-next-line localization/no-dynamic-translation-keys -- keys come from the CMS
t(block.titleKey);
```

## Options

None.
