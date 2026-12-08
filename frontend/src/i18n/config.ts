import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import commonNl from "./locales/nl-BE/common.json";
import authNl from "./locales/nl-BE/auth.json";
import navigationNl from "./locales/nl-BE/navigation.json";
import dashboardNl from "./locales/nl-BE/dashboard.json";
import fleetNl from "./locales/nl-BE/fleet.json";
import bookingsNl from "./locales/nl-BE/bookings.json";
import returnsNl from "./locales/nl-BE/returns.json";
import qualityNl from "./locales/nl-BE/quality.json";
import knowledgeNl from "./locales/nl-BE/knowledge.json";
import integrationsNl from "./locales/nl-BE/integrations.json";
import auditNl from "./locales/nl-BE/audit.json";
import demoNl from "./locales/nl-BE/demo.json";
import errorsNl from "./locales/nl-BE/errors.json";
import accessibilityNl from "./locales/nl-BE/accessibility.json";
import operationsNl from "./locales/nl-BE/operations.json";
import privacyNl from "./locales/nl-BE/privacy.json";

import commonEn from "./locales/en-GB/common.json";
import authEn from "./locales/en-GB/auth.json";
import navigationEn from "./locales/en-GB/navigation.json";
import dashboardEn from "./locales/en-GB/dashboard.json";
import fleetEn from "./locales/en-GB/fleet.json";
import bookingsEn from "./locales/en-GB/bookings.json";
import returnsEn from "./locales/en-GB/returns.json";
import qualityEn from "./locales/en-GB/quality.json";
import knowledgeEn from "./locales/en-GB/knowledge.json";
import integrationsEn from "./locales/en-GB/integrations.json";
import auditEn from "./locales/en-GB/audit.json";
import demoEn from "./locales/en-GB/demo.json";
import errorsEn from "./locales/en-GB/errors.json";
import accessibilityEn from "./locales/en-GB/accessibility.json";
import operationsEn from "./locales/en-GB/operations.json";
import privacyEn from "./locales/en-GB/privacy.json";

import commonFr from "./locales/fr-BE/common.json";
import authFr from "./locales/fr-BE/auth.json";
import navigationFr from "./locales/fr-BE/navigation.json";
import dashboardFr from "./locales/fr-BE/dashboard.json";
import fleetFr from "./locales/fr-BE/fleet.json";
import bookingsFr from "./locales/fr-BE/bookings.json";
import returnsFr from "./locales/fr-BE/returns.json";
import qualityFr from "./locales/fr-BE/quality.json";
import knowledgeFr from "./locales/fr-BE/knowledge.json";
import integrationsFr from "./locales/fr-BE/integrations.json";
import auditFr from "./locales/fr-BE/audit.json";
import demoFr from "./locales/fr-BE/demo.json";
import errorsFr from "./locales/fr-BE/errors.json";
import accessibilityFr from "./locales/fr-BE/accessibility.json";
import operationsFr from "./locales/fr-BE/operations.json";
import privacyFr from "./locales/fr-BE/privacy.json";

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

void i18n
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
    resources: {
      "nl-BE": {
        common: commonNl,
        auth: authNl,
        navigation: navigationNl,
        dashboard: dashboardNl,
        fleet: fleetNl,
        bookings: bookingsNl,
        returns: returnsNl,
        quality: qualityNl,
        knowledge: knowledgeNl,
        integrations: integrationsNl,
        audit: auditNl,
        demo: demoNl,
        errors: errorsNl,
        accessibility: accessibilityNl,
        operations: operationsNl,
        privacy: privacyNl,
      },
      "en-GB": {
        common: commonEn,
        auth: authEn,
        navigation: navigationEn,
        dashboard: dashboardEn,
        fleet: fleetEn,
        bookings: bookingsEn,
        returns: returnsEn,
        quality: qualityEn,
        knowledge: knowledgeEn,
        integrations: integrationsEn,
        audit: auditEn,
        demo: demoEn,
        errors: errorsEn,
        accessibility: accessibilityEn,
        operations: operationsEn,
        privacy: privacyEn,
      },
      "fr-BE": {
        common: commonFr,
        auth: authFr,
        navigation: navigationFr,
        dashboard: dashboardFr,
        fleet: fleetFr,
        bookings: bookingsFr,
        returns: returnsFr,
        quality: qualityFr,
        knowledge: knowledgeFr,
        integrations: integrationsFr,
        audit: auditFr,
        demo: demoFr,
        errors: errorsFr,
        accessibility: accessibilityFr,
        operations: operationsFr,
        privacy: privacyFr,
      },
    },
  });

document.documentElement.lang = i18n.language;
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
});

export default i18n;
