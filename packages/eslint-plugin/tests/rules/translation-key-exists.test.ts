import { copyFileSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { type ESLint, Linter } from "eslint";
import { afterEach, describe, expect, it, vi } from "vitest";
import plugin from "../../src/index.js";
import { translationKeyExists } from "../../src/rules/translation-key-exists.js";
import { createTemplateRuleTester } from "../setup-rule-tester.js";

const fixtures = fileURLToPath(new URL("../fixtures/", import.meta.url));
const en = "i18n/en.json";
const both = ["i18n/en.json", "i18n/fr.json"];

const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  defaultFilenames: { ts: "file.ts", tsx: "file.tsx" },
});
// RuleTester has no `cwd` option; files are resolved against ESLint's cwd, so pass absolute paths.
const abs = (files: string[]): string[] => files.map((file) => path.join(fixtures, file));

ruleTester.run("translation-key-exists", translationKeyExists, {
  valid: [
    { code: 't("home.title");', options: [{ files: abs(both) }] },
    { code: 't("home.welcome");', options: [{ files: abs([en]) }] },
    { code: 't("cart.items", { count });', options: [{ files: abs(both) }] },
    { code: 't("nav.signOut");', options: [{ files: abs(both) }] },
    { code: 't("common:home.title");', options: [{ files: abs([en]) }] },
    { code: 't("home.title");', options: [{ files: abs(["i18n/*.json"]) }] },
    { code: "t(key);", options: [{ files: abs([en]) }] },
    // Without files the rule has nothing to check.
    't("missing.key");',
    { code: 't("missing.key");', options: [{}] },
    { code: 't("missing.key");', options: [{ files: [] }] },
    {
      code: 't("home:title");',
      options: [{ files: abs(["flat.json"]) }],
      settings: { localization: { nsSeparator: false, keySeparator: false } },
    },
  ],
  invalid: [
    {
      code: 't("home.missing");',
      options: [{ files: abs([en]) }],
      errors: [{ messageId: "missing", line: 1, column: 3 }],
    },
    {
      // Missing from one of two files: one report, naming that file.
      code: 't("home.welcome");',
      options: [{ files: abs(both) }],
      errors: [{ messageId: "missing" }],
    },
    {
      code: 't("brand.new");',
      options: [{ files: abs(["i18n/*.json"]) }],
      errors: [{ messageId: "missing" }, { messageId: "missing" }],
    },
    {
      // A key that names a group of keys is not a translation.
      code: 't("home");',
      options: [{ files: abs([en]) }],
      errors: [{ messageId: "missing" }],
    },
    {
      code: 'const a = <Trans i18nKey="home.gone" />;',
      filename: "file.tsx",
      options: [{ files: abs([en]) }],
      errors: [{ messageId: "missing" }],
    },
  ],
});

createTemplateRuleTester().run("translation-key-exists (templates)", translationKeyExists, {
  valid: [{ code: "<p>{{ 'home.title' | translate }}</p>", options: [{ files: abs(both) }] }],
  invalid: [
    {
      code: "<p>{{ 'home.nope' | translate }}</p>",
      options: [{ files: abs([en]) }],
      errors: [{ messageId: "missing", line: 1, column: 7 }],
    },
  ],
});

describe("translation-key-exists files", () => {
  const lint = (files: string[], code = 't("home.title");', cwd = fixtures): Linter.LintMessage[] =>
    new Linter({ cwd }).verify(
      code,
      [
        {
          files: ["**/*.ts"],
          plugins: { localization: plugin as unknown as ESLint.Plugin },
          rules: { "localization/translation-key-exists": ["error", { files }] },
        },
      ],
      path.join(cwd, "file.ts"),
    );

  it("resolves relative paths against ESLint's cwd and names the file relative to it", () => {
    const [message] = lint([en], 't("home.nope");');
    expect(message?.message).toBe(
      `Translation key "home.nope" is missing from ${path.join("i18n", "en.json")}.`,
    );
  });

  it("fails loudly on a missing file, an unmatched glob or invalid JSON", () => {
    expect(() => lint(["i18n/de.json"])).toThrow(/file not found/);
    expect(() => lint(["i18n/*.yaml"])).toThrow(/no file matches/);
    expect(() => lint(["nowhere/*.json"])).toThrow(/folder not found/);
    expect(() => lint(["broken/invalid.json"])).toThrow(/cannot parse/);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("re-reads a translation file after it changes, checking at most once a second", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const dir = mkdtempSync(path.join(tmpdir(), "l10n-keys-"));
    const file = path.join(dir, "en.json");
    try {
      copyFileSync(path.join(fixtures, en), file);
      expect(lint(["en.json"], 't("home.added");', dir)).toHaveLength(1);
      writeFileSync(file, JSON.stringify({ home: { added: "New" } }));
      const later = new Date(Date.now() + 5_000);
      utimesSync(file, later, later);
      // Within the second: the cached keys are still used.
      expect(lint(["en.json"], 't("home.added");', dir)).toHaveLength(1);
      vi.advanceTimersByTime(1_500);
      expect(lint(["en.json"], 't("home.added");', dir)).toHaveLength(0);
      // Unchanged file after the second: still the new keys.
      vi.advanceTimersByTime(1_500);
      expect(lint(["en.json"], 't("home.added");', dir)).toHaveLength(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
