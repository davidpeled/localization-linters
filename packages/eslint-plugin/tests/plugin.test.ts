import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import plugin, { rules } from "../src/index.js";

const ruleNames = Object.keys(rules);
const docsDir = new URL("../../../docs/eslint-plugin/rules/", import.meta.url);
const testsDir = new URL("./rules/", import.meta.url);
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

const enabled = (preset: "recommended" | "react" | "angular"): string[] =>
  Object.keys(plugin.configs[preset].rules ?? {})
    .map((key) => key.replace(/^localization\//, ""))
    .sort();

describe("plugin", () => {
  it("exposes name and version metadata", () => {
    expect(plugin.meta.name).toBe("eslint-plugin-localization");
    expect(plugin.meta.version).toEqual(expect.any(String));
  });

  it.each(["recommended", "react", "angular"] as const)(
    "exposes a %s flat config that registers the plugin",
    (preset) => {
      expect(plugin.configs[preset].plugins).toEqual({ localization: plugin });
      expect(plugin.configs[preset].name).toBe(`localization/${preset}`);
      for (const name of enabled(preset)) expect(ruleNames).toContain(name);
    },
  );

  it("splits the rules by framework", () => {
    expect(enabled("recommended")).not.toContain("no-hardcoded-jsx-text");
    expect(enabled("recommended")).not.toContain("no-hardcoded-template-text");
    expect(enabled("react")).toContain("no-hardcoded-jsx-text");
    expect(enabled("react")).not.toContain("no-hardcoded-template-text");
    expect(enabled("angular")).toContain("no-hardcoded-template-text");
    expect(enabled("angular")).not.toContain("no-hardcoded-jsx-text");
    for (const name of enabled("recommended")) {
      expect(enabled("react")).toContain(name);
      expect(enabled("angular")).toContain(name);
    }
  });

  it("leaves opt-in rules out of every preset", () => {
    for (const preset of ["recommended", "react", "angular"] as const) {
      expect(enabled(preset)).not.toContain("no-dynamic-translation-keys");
    }
  });
});

describe.runIf(ruleNames.length > 0)("every rule", () => {
  const docs = readdirSync(docsDir).filter((f) => f.endsWith(".md"));
  const tests = readdirSync(testsDir).filter((f) => f.endsWith(".test.ts"));

  it.each(ruleNames)("%s has docs, a test, a README row and meta", (name) => {
    expect(docs).toContain(`${name}.md`);
    expect(tests).toContain(`${name}.test.ts`);
    expect(readme).toContain(`[\`${name}\`]`);
    expect(readFileSync(new URL(`${name}.md`, docsDir), "utf8")).toMatch(
      new RegExp(`^# localization/${name}\\n`),
    );
    const rule = rules[name];
    expect(rule?.meta.docs?.description).toBeTruthy();
  });
});
