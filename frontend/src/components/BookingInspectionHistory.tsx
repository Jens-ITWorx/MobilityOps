import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { BookingDetail } from "../api/types";
import { useLocaleFormat } from "../i18n/format";
import { SectionHeading } from "./PageChrome";

/** What happened at departure and return, still visible after the result panel is gone. */
export function BookingInspectionHistory({ booking }: { booking: BookingDetail }) {
  const { t } = useTranslation(["bookings", "fleet"]);
  const { formatDateTime, formatNumber } = useLocaleFormat();
  if (booking.inspections.length === 0 && booking.related_issue_refs.length === 0) return null;
  const kmDriven =
    booking.start_odometer_km !== null && booking.end_odometer_km !== null && booking.end_odometer_km >= booking.start_odometer_km
      ? booking.end_odometer_km - booking.start_odometer_km
      : null;

  return (
    <section className="record-surface booking-inspection-history" aria-labelledby="booking-history-heading">
      <SectionHeading headingId="booking-history-heading" title={t("history.title")} description={t("history.description")} />
      {kmDriven !== null && <p className="booking-history-distance">{t("history.kmDriven", { km: formatNumber(kmDriven) })}</p>}
      <ul className="record-list">
        {booking.inspections.map((inspection) => (
          <li key={inspection.public_ref}>
            <span><strong>{t(`fleet:detail.inspectionTypes.${inspection.type}`, { defaultValue: inspection.type })}</strong> · {inspection.public_ref}</span>
            <span>{formatNumber(inspection.odometer_km)} km</span>
            <span>{t("fleet:detail.fuel", { percent: inspection.fuel_level_percent })}</span>
            {!inspection.cleanliness_ok && <span className="badge severity-medium">{t("history.notClean")}</span>}
            {inspection.damage_reported && <span className="badge severity-high">{t("fleet:detail.damage")}</span>}
            {inspection.technical_warning && <span className="badge severity-high">{t("fleet:detail.technicalWarning")}</span>}
            {inspection.cleanliness_ok && !inspection.damage_reported && !inspection.technical_warning && <span className="badge status-available">{t("history.noFindings")}</span>}
            <time dateTime={inspection.completed_at}>{formatDateTime(inspection.completed_at)}</time>
            {inspection.completed_by && <span>{t("history.by", { name: inspection.completed_by })}</span>}
            {inspection.notes && <span className="booking-history-notes">{inspection.notes}</span>}
          </li>
        ))}
      </ul>
      {booking.related_issue_refs.length > 0 && (
        <p className="booking-history-issues">
          {t("history.relatedIssues")}{" "}
          {booking.related_issue_refs.map((ref, index) => (
            <span key={ref}>{index > 0 && ", "}<Link to={`/data-quality/${ref}`}>{ref}</Link></span>
          ))}
        </p>
      )}
    </section>
  );
}
