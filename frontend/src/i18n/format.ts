import { useTranslation } from "react-i18next";

const TIME_ZONE = "Europe/Brussels";

export function useLocaleFormat() {
  const { i18n } = useTranslation();
  const locale = i18n.language || "nl-BE";

  return {
    locale,
    formatDate(value: string | Date): string {
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: TIME_ZONE }).format(
        new Date(value),
      );
    },
    formatShortDate(value: string | Date): string {
      return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", timeZone: TIME_ZONE }).format(
        new Date(value),
      );
    },
    formatDateTime(value: string | Date): string {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: TIME_ZONE,
      }).format(new Date(value));
    },
    formatTime(value: string | Date): string {
      return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(
        new Date(value),
      );
    },
    formatNumber(value: number): string {
      return new Intl.NumberFormat(locale).format(value);
    },
  };
}
