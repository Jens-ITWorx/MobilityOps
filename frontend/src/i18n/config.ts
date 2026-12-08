import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import type { BackendModule, ReadCallback, ResourceKey } from "i18next";

// Every locale file is its own lazily loaded chunk: a visitor downloads only the active
// language (and nl-BE as fallback) instead of all three languages up front.
const localeLoaders = import.meta.glob<{ default: ResourceKey }>("./locales/*/*.json");

const lazyLocaleBackend: BackendModule = {
  type: "backend",
  init() {},
  read(language: string, namespace: string, callback: ReadCallback) {
    const load = localeLoaders[`./locales/${language}/${namespace}.json`];
    if (!load) {
      callback(new Error(`Missing locale file ${language}/${namespace}`), false);
      return;
    }
    load().then(
      (module) => callback(null, module.default),
      (error: unknown) => callback(error instanceof Error ? error : new Error(String(error)), false),
    );
  },
};




export const SUPPORTED_LANGUAGES = ["nl-BE", "en-GB", "fr-BE"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: SupportedLanguage = "nl-BE";
export const LANGUAGE_STORAGE_KEY = "fleetops.language";

export const NAMESPACES = [
  "common",
  "auth",
  "navigation",
  "dashboard",
  "fleet",
  "bookings",
  "returns",
  "quality",
  "knowledge",
  "integrations",
  "audit",
  "demo",
  "errors",
  "accessibility",
  "operations",
  "privacy",
] as const;

function readStoredLanguage(): SupportedLanguage {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored && (SUPPORTED_LANGUAGES as readonly string[]).includes(stored)) {
      return stored as SupportedLanguage;
    }
  } catch {
    // localStorage unavailable (e.g. private-mode edge cases) -- fall back to default.
  }
  return DEFAULT_LANGUAGE;
}

export function persistLanguage(language: SupportedLanguage): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Best effort only; the in-memory i18next language still changes for this session.
  }
}

/** Resolves once the active language (and its fallback) is loaded; render after this. */
export const i18nReady = i18n
  .use(lazyLocaleBackend)
  .use(initReactI18next)
  .init({
    lng: readStoredLanguage(),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,
    ns: NAMESPACES,
    defaultNS: "common",
    // A missing key must never render silently as empty/blank text -- surface it loudly
    // (the key itself) so it's caught immediately in development and by the
    // translation-coverage test, rather than shipping a blank UI label.
    returnEmptyString: false,
    interpolation: { escapeValue: false },
    // The app renders only after i18nReady, and changeLanguage switches only once the
    // new language has loaded, so components never need to suspend for translations.
    react: { useSuspense: false },
  });

document.documentElement.lang = i18n.language;
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
});

export default i18n;
