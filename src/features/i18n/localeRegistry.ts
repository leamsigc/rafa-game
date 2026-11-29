/**
 * Locale registry.
 *
 * Translations are keyed by the English source string. Every `locales/<code>/`
 * folder may contain any number of part files that default-export an
 * `English -> translation` map. They are merged automatically at build time, so
 * adding a new part file never requires touching a central index.
 */
import type { LanguageId } from "./i18n";

type Dict = Record<string, string>;
type Vars = Record<string, string | number | undefined>;

const modules = import.meta.glob("./locales/*/**/*.ts", { eager: true }) as Record<
  string,
  { default?: Dict }
>;

const LOCALES: Record<string, Dict> = {};

for (const [path, mod] of Object.entries(modules)) {
  const match = path.match(/\.\/locales\/([a-z]{2})\//);
  if (!match) continue;
  const code = match[1];
  LOCALES[code] = { ...(LOCALES[code] || {}), ...(mod.default || {}) };
}

export function baseLanguage(language: string): string {
  return language.split("-")[0].toLowerCase();
}

function interpolate(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, key: string) =>
    vars[key] === undefined ? whole : String(vars[key])
  );
}

/** True when the exact English source string has a translation for this language. */
export function hasTranslation(language: LanguageId | string, text: string): boolean {
  const dict = LOCALES[baseLanguage(language)];
  return !!dict && Object.prototype.hasOwnProperty.call(dict, text);
}

/**
 * Translate an English source string (optionally interpolating `{placeholders}`).
 * Falls back to the English source when no translation exists, so partial
 * coverage never shows raw keys.
 */
export function translateText(
  language: LanguageId | string,
  text: string,
  vars?: Vars
): string {
  const dict = LOCALES[baseLanguage(language)];
  const translated = dict?.[text];
  return interpolate(translated === undefined ? text : translated, vars);
}

/** All translation sources merged for a language — used by tooling/tests. */
export function localeDictionary(language: LanguageId | string): Dict {
  return LOCALES[baseLanguage(language)] || {};
}
