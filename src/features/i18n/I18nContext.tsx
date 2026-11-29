import React, { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANGUAGE, type LanguageId } from "./i18n";
import { translateText } from "./localeRegistry";

type Vars = Record<string, string | number | undefined>;
export type TranslateFn = (text: string, vars?: Vars) => string;

interface I18nContextValue {
  language: LanguageId;
  t: TranslateFn;
}

const I18nContext = createContext<I18nContextValue>({
  language: DEFAULT_LANGUAGE,
  t: (text, vars) => translateText(DEFAULT_LANGUAGE, text, vars),
});

interface I18nProviderProps {
  language: LanguageId;
  children: React.ReactNode;
}

/**
 * Makes the active language available to every component below it, so nested
 * modals and HUD pieces can translate themselves without prop drilling.
 */
export const I18nProvider: React.FC<I18nProviderProps> = ({ language, children }) => {
  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      t: (text, vars) => translateText(language, text, vars),
    }),
    [language]
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

/** Translate a UI string for the active language. */
export function useT(): TranslateFn {
  return useContext(I18nContext).t;
}

/** Read the active language code. */
export function useLanguage(): LanguageId {
  return useContext(I18nContext).language;
}
