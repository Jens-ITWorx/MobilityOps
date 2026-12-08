import { useTranslation } from "react-i18next";

export function SeverityBadge({ severity }: { severity: "low" | "medium" | "high" }) {
  const { t } = useTranslation("quality");
  return <span className={`badge severity-${severity}`}>{t(`severities.${severity}`)}</span>;
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <span className={`badge status-${status}`}>{label ?? status.replace(/_/g, " ")}</span>;
}
