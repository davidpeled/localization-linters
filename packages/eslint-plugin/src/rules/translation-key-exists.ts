import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { createRule } from "../utils/create-rule.js";
import { getSettings } from "../utils/settings.js";
import { stripNamespace, translationKeyListeners } from "../utils/translation-keys.js";

/** i18next plural suffixes: `items` exists when `items_one` / `items_other` does. */
const PLURAL_SUFFIXES = ["zero", "one", "two", "few", "many", "other"];

type Options = [{ files?: string[] }];
type MessageIds = "missing";

interface LoadedFile {
  mtimeMs: number;
  /** When the file's modification time was last read. */
  checkedAt: number;
  keys: Set<string>;
}

const loaded = new Map<string, LoadedFile>();
/** How long a translation file is trusted before its modification time is read again. */
const RECHECK_MS = 1000;

/** Every leaf key of a translation object, nested levels joined with `separator`. */
function collectKeys(
  value: unknown,
  separator: string | false,
  prefix: string,
  keys: Set<string>,
): void {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    if (prefix) keys.add(prefix);
    return;
  }
  for (const [name, child] of Object.entries(value)) {
    const key = prefix ? `${prefix}${separator || "."}${name}` : name;
    collectKeys(child, separator, key, keys);
  }
}

/** The keys of one translation file, re-read only when the file changes (editors keep ESLint running). */
function readKeys(file: string, separator: string | false): Set<string> {
  const cacheKey = `${file}\0${String(separator)}`;
  const cached = loaded.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.checkedAt < RECHECK_MS) return cached.keys;
  const { mtimeMs } = statSync(file);
  if (cached?.mtimeMs === mtimeMs) {
    cached.checkedAt = now;
    return cached.keys;
  }

  let json: unknown;
  try {
    json = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(
      `localization/translation-key-exists: cannot parse ${file}: ${(error as Error).message}`,
      { cause: error },
    );
  }
  const keys = new Set<string>();
  collectKeys(json, separator, "", keys);
  loaded.set(cacheKey, { mtimeMs, checkedAt: now, keys });
  return keys;
}

/** `files` resolved against `cwd`; a `*` in the file name matches any characters (`i18n/*.json`). */
function resolveFiles(cwd: string, files: readonly string[]): string[] {
  return files.flatMap((pattern) => {
    const absolute = path.resolve(cwd, pattern);
    const name = path.basename(absolute);
    if (!name.includes("*")) return [absolute];
    const dir = path.dirname(absolute);
    const regex = new RegExp(
      `^${name.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`,
    );
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      throw new Error(`localization/translation-key-exists: folder not found for "${pattern}"`);
    }
    const matches = entries.filter((entry) => regex.test(entry)).sort();
    if (matches.length === 0) {
      throw new Error(`localization/translation-key-exists: no file matches "${pattern}"`);
    }
    return matches.map((entry) => path.join(dir, entry));
  });
}

export const translationKeyExists = createRule<Options, MessageIds>({
  name: "translation-key-exists",
  meta: {
    type: "problem",
    docs: {
      description: "Require every translation key to exist in each configured translation file",
      recommended: true,
    },
    messages: {
      missing: 'Translation key "{{key}}" is missing from {{file}}.',
    },
    defaultOptions: [{}],
    schema: [
      {
        type: "object",
        properties: {
          files: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            description:
              "JSON translation files, relative to ESLint's working directory. A `*` in the file name matches any characters.",
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  create(context, [options]) {
    if (!options.files || options.files.length === 0) return {};
    const { nsSeparator, keySeparator } = getSettings(context);
    const cwd = context.cwd;
    const files = resolveFiles(cwd, options.files).map((file) => {
      try {
        return { file, keys: readKeys(file, keySeparator) };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          throw new Error(`localization/translation-key-exists: file not found: ${file}`, {
            cause: error,
          });
        }
        throw error;
      }
    });

    const exists = (keys: Set<string>, key: string): boolean =>
      keys.has(key) || PLURAL_SUFFIXES.some((suffix) => keys.has(`${key}_${suffix}`));

    return translationKeyListeners(context, (reference) => {
      if (reference.kind !== "static") return;
      const key = stripNamespace(reference.key, nsSeparator);
      for (const { file, keys } of files) {
        if (exists(keys, key)) continue;
        context.report({
          loc: reference.loc,
          messageId: "missing",
          data: { key: reference.key, file: path.relative(cwd, file) || file },
        });
      }
    });
  },
});
