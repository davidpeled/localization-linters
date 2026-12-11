import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import templateParser from "@angular-eslint/template-parser";
import tsParser from "@typescript-eslint/parser";
import { ESLint, type Linter } from "eslint";
import { describe, expect, it } from "vitest";
import plugin from "../src/index.js";
import type { Framework } from "../src/utils/create-rule.js";

const examples = fileURLToPath(new URL("../../../examples/", import.meta.url));

interface Example {
  framework: Framework;
  /** Translation files, relative to the framework's examples folder. */
  translationFiles: string;
  files: string[];
  expect: RegExp;
}

const EXAMPLES: Example[] = [
  {
    framework: "react",
    translationFiles: "storefront/src/i18n/locales/*.json",
    files: ["**/*.ts", "**/*.tsx"],
    expect: /^\/\/ expect: (.+)$/gm,
  },
  {
    framework: "angular",
    translationFiles: "storefront/src/assets/i18n/*.json",
    files: ["**/*.ts", "**/*.html"],
    expect: /^(?:\/\/|<!--) expect: (.+?)(?: -->)?$/gm,
  },
];

/** Every rule that applies to `framework`, whether or not its preset turns it on. */
const frameworkRules = (framework: Framework): string[] =>
  Object.entries(plugin.rules)
    .filter(([, rule]) => rule.meta.docs?.frameworks?.includes(framework) ?? true)
    .map(([name]) => `localization/${name}`)
    .sort();

function createLinter(example: Example): ESLint {
  return new ESLint({
    cwd: `${examples}${example.framework}`,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.ts", "**/*.tsx"],
        languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
      },
      { files: ["**/*.html"], languageOptions: { parser: templateParser } },
      plugin.configs[example.framework] as Linter.Config,
      {
        rules: {
          "localization/no-dynamic-translation-keys": "error",
          "localization/translation-key-exists": ["error", { files: [example.translationFiles] }],
        },
      },
    ],
  });
}

describe.each(EXAMPLES)("$framework examples", (example) => {
  const root = `${examples}${example.framework}/`;
  const expectedRules = (filePath: string): string[] =>
    [...readFileSync(filePath, "utf8").matchAll(example.expect)]
      .flatMap((match) => match[1]!.split(/,\s*/))
      .sort();
  const lint = (folder: string) =>
    createLinter(example).lintFiles(example.files.map((pattern) => `${folder}/src/${pattern}`));

  it("the storefront passes every rule", async () => {
    const results = await lint("storefront");
    expect(results.length).toBeGreaterThanOrEqual(4);
    const problems = results.flatMap((result) =>
      result.messages.map(
        (message) => `${result.filePath}: ${message.ruleId ?? "parse"} ${message.message}`,
      ),
    );
    expect(problems).toEqual([]);
  });

  describe("violations", async () => {
    const results = await lint("storefront-violations");

    it("cover every rule that applies to the framework", () => {
      const covered = new Set(results.flatMap((result) => expectedRules(result.filePath)));
      expect([...covered].sort()).toEqual(frameworkRules(example.framework));
    });

    it.each(results.map((result) => [result.filePath.slice(root.length), result] as const))(
      "%s reports exactly its expected rules",
      (_name, result) => {
        const expected = expectedRules(result.filePath);
        expect(expected.length).toBeGreaterThan(0);
        expect(
          [...new Set(result.messages.map((message) => message.ruleId ?? "parse"))].sort(),
        ).toEqual(expected);
      },
    );
  });
});
