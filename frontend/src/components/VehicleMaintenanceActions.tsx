import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { describeApiError, type ApiErrorInfo } from "../api/errorMessages";
import type { MaintenanceRecord, VehicleDetail } from "../api/types";
import { ApiErrorNotice } from "./PageChrome";
import { brusselsLocalToIso, toBrusselsDate } from "../i18n/brusselsDateTime";

export function VehicleMaintenanceActions({ vehicle, onSaved }: { vehicle: VehicleDetail; onSaved: () => void }) {
  const { t } = useTranslation(["fleet", "errors"]);
  const [showRecord, setShowRecord] = useState(false);
  const [occurredAt, setOccurredAt] = useState(() => toBrusselsDate(new Date()));
  const [odometer, setOdometer] = useState(vehicle.odometer_km);
  const [category, setCategory] = useState("periodic_service");
  const [summary, setSummary] = useState("");
  const [nextService, setNextService] = useState(vehicle.next_service_km);
  const [releaseReason, setReleaseReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  async function recordMaintenance(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(null);
    try {
      await api.post<MaintenanceRecord>(`/api/v1/vehicles/${vehicle.public_ref}/maintenance`, {
        occurred_at: brusselsLocalToIso(`${occurredAt}T12:00`), odometer_km: odometer,
        category, summary, next_service_km: nextService, mark_maintenance: true,
      });
      setShowRecord(false); setSummary(""); onSaved();
    } catch (err) { setError(describeApiError(t, err, "fleet:maintenance.failed")); }
    finally { setSaving(false); }
  }

  async function release(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(null);
    try {
      await api.post(`/api/v1/vehicles/${vehicle.public_ref}/release`, { reason: releaseReason });
      setReleaseReason(""); onSaved();
    } catch (err) { setError(describeApiError(t, err, "fleet:maintenance.releaseFailed")); }
    finally { setSaving(false); }
  }

  return <section className="record-surface maintenance-actions">
    <div className="section-heading"><div><h2>{t("maintenance.actionsTitle")}</h2><p>{t("maintenance.actionsDescription")}</p></div>{!showRecord && <button type="button" className="button button-secondary" onClick={() => setShowRecord(true)}>{t("maintenance.add")}</button>}</div>
    <ApiErrorNotice error={error} />
    {showRecord && <form onSubmit={recordMaintenance}>
      <div className="form-grid">
        <label>{t("maintenance.date")}<input type="date" required value={occurredAt} onChange={(event) => setOccurredAt(event.target.value)} /></label>
        <label>{t("maintenance.odometer")}<input type="number" min={vehicle.odometer_km} required value={odometer} onChange={(event) => setOdometer(Number(event.target.value))} /></label>
        <label>{t("maintenance.category")}<select value={category} onChange={(event) => setCategory(event.target.value)}>{["periodic_service", "repair", "inspection", "tyres", "other"].map((value) => <option value={value} key={value}>{t(`detail.maintenanceCategories.${value}`, { defaultValue: value })}</option>)}</select></label>
        <label>{t("maintenance.nextService")}<input type="number" min={odometer} required value={nextService} onChange={(event) => setNextService(Number(event.target.value))} /></label>
      </div>
      <label>{t("maintenance.summary")}<textarea required minLength={3} maxLength={2000} value={summary} onChange={(event) => setSummary(event.target.value)} /></label>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={() => setShowRecord(false)}>{t("maintenance.cancel")}</button><button className="button button-primary" disabled={saving}>{saving ? t("maintenance.saving") : t("maintenance.save")}</button></div>
    </form>}
    {["cleaning", "maintenance", "blocked"].includes(vehicle.operational_status) && <form className="release-form" onSubmit={release}><label>{t("maintenance.releaseReason")}<input required minLength={3} maxLength={500} value={releaseReason} onChange={(event) => setReleaseReason(event.target.value)} placeholder={t("maintenance.releasePlaceholder")} /></label><button className="button button-primary" disabled={saving || releaseReason.trim().length < 3}>{t("maintenance.release")}</button></form>}
  </section>;
}
