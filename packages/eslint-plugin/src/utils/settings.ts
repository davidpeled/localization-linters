import type { TSESLint } from "@typescript-eslint/utils";

/**
 * Shared, plugin-wide settings, read from `settings.localization` in the user's ESLint config:
 *
 * ```js
 * export default [{ settings: { localization: { translationFunctions: ["t", "*.instant"] } } }];
 * ```
 *
 * Every field is optional; anything left out keeps the default.
 */
export interface LocalizationSettings {
  /**
   * Functions that take a translation key as their first argument (an object argument is read through its `id`
   * property, as in react-intl's `formatMessage({ id })`). `"t"` matches a call to `t(...)`; `"i18n.t"` matches
   * `i18n.t(...)` and `this.i18n.t(...)`; a leading `*` matches any receiver: `"*.instant"` matches
   * `this.translate.instant(...)`. Also used for calls in Angular templates (`t('key')` from `*transloco`).
   */
  translationFunctions?: string[];
  /** Functions added to the defaults. */
  extraTranslationFunctions?: string[];
  /** Angular pipes whose input is a translation key: `{{ 'home.title' | translate }}`. */
  translationPipes?: string[];
  /** JSX components and the prop that holds their translation key: `{ Trans: "i18nKey" }`. */
  translationComponents?: Record<string, string>;
  /** Separator between an i18next namespace and the key (`"common:save"`), or `false` for none. */
  nsSeparator?: string | false;
  /** Separator between the levels of a nested key (`"home.title"`), or `false` for flat keys. */
  keySeparator?: string | false;
}

export interface ResolvedSettings {
  translationFunctions: string[];
  translationPipes: Set<string>;
  translationComponents: Map<string, string>;
  nsSeparator: string | false;
  keySeparator: string | false;
}

export const DEFAULT_TRANSLATION_FUNCTIONS = [
  // i18next, react-i18next, vue-i18n style
  "t",
  "*.t",
  // react-intl
  "formatMessage",
  "*.formatMessage",
  // ngx-translate
  "*.instant",
  "translate.get",
  "translate.stream",
  "translateService.get",
  "translateService.stream",
  // Transloco
  "translate",
  "*.selectTranslate",
  "translocoService.translate",
  "transloco.translate",
  // ngx-translate-extract and transloco-keys-manager markers
  "marker",
];

export const DEFAULT_TRANSLATION_PIPES = ["translate", "transloco"];

export const DEFAULT_TRANSLATION_COMPONENTS: Record<string, string> = {
  Trans: "i18nKey",
  FormattedMessage: "id",
};

const cache = new WeakMap<object, ResolvedSettings>();
const EMPTY = {};

/** `settings.localization` merged with the defaults, resolved once per settings object. */
export function getSettings(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
): ResolvedSettings {
  const raw = context.settings["localization"];
  const settings: LocalizationSettings = typeof raw === "object" && raw !== null ? raw : EMPTY;
  let resolved = cache.get(settings);
  if (!resolved) {
    resolved = {
      translationFunctions: [
        ...(settings.translationFunctions ?? DEFAULT_TRANSLATION_FUNCTIONS),
        ...(settings.extraTranslationFunctions ?? []),
      ],
      translationPipes: new Set(settings.translationPipes ?? DEFAULT_TRANSLATION_PIPES),
      translationComponents: new Map(
        Object.entries(settings.translationComponents ?? DEFAULT_TRANSLATION_COMPONENTS),
      ),
      nsSeparator: settings.nsSeparator ?? ":",
      keySeparator: settings.keySeparator ?? ".",
    };
    cache.set(settings, resolved);
  }
  return resolved;
}
