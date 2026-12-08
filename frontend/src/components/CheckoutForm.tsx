import { FormEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { describeApiError, type ApiErrorInfo } from "../api/errorMessages";
import type { CheckoutBookingResult, VehicleDetail } from "../api/types";
import { ApiErrorNotice, LoadingState, SectionHeading } from "./PageChrome";

export function CheckoutForm({ bookingRef, vehicleRef, onRecorded }: { bookingRef: string; vehicleRef: string; onRecorded: (result: CheckoutBookingResult) => void }) {
  const { t } = useTranslation(["bookings", "errors", "fleet"]);
  const [odometer, setOdometer] = useState<number | null>(null);
  const [vehicleStatus, setVehicleStatus] = useState<string | null>(null);
  const [fuel, setFuel] = useState(100);
  const [clean, setClean] = useState(true);
  const [damage, setDamage] = useState(false);
  const [warning, setWarning] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  useEffect(() => {
    api.get<VehicleDetail>(`/api/v1/vehicles/${vehicleRef}`)
      .then((vehicle) => {
        setOdometer(vehicle.odometer_km);
        setVehicleStatus(vehicle.operational_status);
      })
      .catch((err) => setError(describeApiError(t, err)));
  }, [t, vehicleRef]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (odometer === null) return;
    setSaving(true);
    setError(null);
    try {
      const result = await api.post<CheckoutBookingResult>(`/api/v1/bookings/${bookingRef}/checkout`, {
        start_odometer_km: odometer,
        fuel_level_percent: fuel,
        cleanliness_ok: clean,
        damage_reported: damage,
        technical_warning: warning,
        notes: notes || null,
      });
      onRecorded(result);
    } catch (err) {
      setError(describeApiError(t, err, "bookings:checkout.failed"));
    } finally {
      setSaving(false);
    }
  }

  const notReady = vehicleStatus !== null && vehicleStatus !== "available";
  if (odometer === null && !error) return <LoadingState label={t("checkout.preparing")} />;
  return <form className="return-form record-surface" onSubmit={submit}>
    <SectionHeading title={t("checkout.title")} description={t("checkout.description")} />
    <div className="return-capture">
      <ApiErrorNotice error={error} />
      {notReady && <p className="error" role="alert">{t("checkout.vehicleNotReady", { vehicle: vehicleRef, status: t(`fleet:statuses.${vehicleStatus}`, { defaultValue: vehicleStatus }) })}</p>}
      <div className="form-grid">
        <label>{t("checkout.odometer")}<input type="number" min={0} required value={odometer ?? ""} onChange={(event) => setOdometer(Number(event.target.value))} /></label>
        <label>{t("checkout.fuel")}<input type="number" min={0} max={100} required value={fuel} onChange={(event) => setFuel(Number(event.target.value))} /></label>
      </div>
      <fieldset className="condition-fieldset"><legend>{t("checkout.condition")}</legend>
        <label className="check-card"><input type="checkbox" checked={clean} onChange={(event) => setClean(event.target.checked)} /> {t("checkout.clean")}</label>
        <label className="check-card"><input type="checkbox" checked={damage} onChange={(event) => setDamage(event.target.checked)} /> {t("checkout.damage")}</label>
        <label className="check-card"><input type="checkbox" checked={warning} onChange={(event) => setWarning(event.target.checked)} /> {t("checkout.warning")}</label>
      </fieldset>
      <label>{t("checkout.notes")}<textarea maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
    </div>
    <div className="form-actions"><button type="submit" className="button button-primary" disabled={saving || odometer === null || notReady}>{saving ? t("checkout.saving") : t("checkout.submit")}</button></div>
  </form>;
}
