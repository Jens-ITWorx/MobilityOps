import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { describeApiError, type ApiErrorInfo } from "../api/errorMessages";
import type { RegisterReturnRequest, RegisterReturnResult, ReturnPreviewResult } from "../api/types";
import { useAuth } from "../context/AuthContext";
import { useDemoGuide } from "../context/DemoGuideContext";
import { useDemoManifest } from "../context/DemoManifestContext";
import { useLocaleFormat } from "../i18n/format";
import { DEMO_GUIDE_STEPS } from "../data/demoGuideSteps";
import { Icon } from "./Icons";
import { StatusBadge } from "./Badge";
import { ApiErrorNotice } from "./PageChrome";

function newIdempotencyKey(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `key-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function ReturnResultPanel({ result }: { result: RegisterReturnResult }) {
  const { t } = useTranslation("returns");
  const { user } = useAuth();
  const navigate = useNavigate();
  const { manifest } = useDemoManifest();
  const { open: guideOpen, currentIndex, completeAndAdvance } = useDemoGuide();
  const canSeeManagerEvidence = user?.role === "operations_manager";

  function continueDemo() {
    completeAndAdvance();
    const nextIndex = Math.min(currentIndex + 1, DEMO_GUIDE_STEPS.length - 1);
    navigate(DEMO_GUIDE_STEPS[nextIndex].route(manifest));
  }

  return (
    <section className="panel return-result success-panel" aria-labelledby="return-result-heading" aria-live="polite">
      <div className="result-heading"><span><Icon name="check" /></span><div><p className="page-eyebrow">{t("result.committedLocally")}</p><h2 id="return-result-heading">{t("result.heading")}</h2></div></div>
      <dl className="detail-grid">
        <div><dt>{t("result.inspection")}</dt><dd>{result.inspection_ref}</dd></div>
        <div><dt>{t("result.resultingStatus")}</dt><dd><StatusBadge status={result.resulting_vehicle_status} label={t(`fleet:statuses.${result.resulting_vehicle_status}`, { defaultValue: result.resulting_vehicle_status })} /></dd></div>
        <div>
          <dt>{t("result.qualityIssue")}</dt>
          <dd>
            {result.quality_issue_ref ? (
              canSeeManagerEvidence ? (
                <Link to={`/data-quality/${result.quality_issue_ref}`}>{result.quality_issue_ref}</Link>
              ) : (
                result.quality_issue_ref
              )
            ) : (
              t("result.noneCreated")
            )}
          </dd>
        </div>
        <div>
          <dt>{t("result.automationEvent")}</dt>
          <dd>{t("result.queuedForDelivery", { ref: result.workflow_event_id.slice(0, 8) })}</dd>
        </div>
        <div>
          <dt>{t("result.nextBookingRisk")}</dt>
          <dd>
            {result.next_booking_risk
              ? t("result.nextBookingRiskValue", {
                  ref: result.next_booking_risk.booking_ref,
                  status: result.next_booking_risk.at_risk ? t("result.atRisk") : t("result.lowRisk"),
                })
              : t("result.noUpcomingBooking")}
          </dd>
        </div>
      </dl>
      {result.odometer_regression && (
        <p className="error" role="alert">{t("result.odometerRegressionNotice")}</p>
      )}
      <div className="result-links">
        <Link className="button button-secondary" to={`/vehicles/${result.vehicle_ref}`}>{t("result.viewVehicle", { ref: result.vehicle_ref })}<Icon name="chevron" /></Link>
        {canSeeManagerEvidence && <Link className="button button-secondary" to="/automation">{t("result.viewAutomation")}<Icon name="chevron" /></Link>}
        {canSeeManagerEvidence && <Link className="button button-secondary" to={`/audit?correlation_id=${result.correlation_id}`}>{t("result.viewTrace")}<Icon name="chevron" /></Link>}
        {guideOpen && (
          <button type="button" className="button button-primary" onClick={continueDemo}>
            {t("result.continueDemo")} <Icon name="chevron" />
          </button>
        )}
      </div>
    </section>
  );
}

export function ReturnForm({
  bookingRef,
  onRegistered,
  suggestedOdometerKm,
}: {
  bookingRef: string;
  onRegistered: (result: RegisterReturnResult) => void;
  suggestedOdometerKm?: number;
}) {
  const { t } = useTranslation(["returns", "errors"]);
  const { formatNumber, formatDateTime } = useLocaleFormat();
  const [odometer, setOdometer] = useState(suggestedOdometerKm !== undefined ? String(suggestedOdometerKm) : "");
  const [fuel, setFuel] = useState("50");
  const [cleanlinessOk, setCleanlinessOk] = useState(true);
  const [damageReported, setDamageReported] = useState(false);
  const [technicalWarning, setTechnicalWarning] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [step, setStep] = useState<"capture" | "review">("capture");
  const [preview, setPreview] = useState<ReturnPreviewResult | null>(null);

  function currentBody(): RegisterReturnRequest {
    return {
      end_odometer_km: Number(odometer),
      fuel_level_percent: Number(fuel),
      cleanliness_ok: cleanlinessOk,
      damage_reported: damageReported,
      technical_warning: technicalWarning,
      notes: notes || undefined,
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (step === "capture") {
      setError(null);
      setPreviewing(true);
      try {
        const evaluated = await api.post<ReturnPreviewResult>(
          `/api/v1/bookings/${bookingRef}/return-preview`,
          currentBody(),
        );
        setPreview(evaluated);
        setStep("review");
      } catch (err) {
        setError(describeApiError(t, err));
      } finally {
        setPreviewing(false);
      }
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const registered = await api.post<RegisterReturnResult>(
        `/api/v1/bookings/${bookingRef}/return`,
        currentBody(),
        { "Idempotency-Key": idempotencyKey },
      );
      onRegistered(registered);
    } catch (err) {
      setError(describeApiError(t, err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="panel return-form" onSubmit={handleSubmit} aria-labelledby="return-form-heading">
      <div className="return-progress" aria-label={t("progress.ariaLabel")}><span className="is-complete"><i>1</i> {t("progress.capture")}</span><b /><span className={step === "review" ? "is-active" : ""}><i>2</i> {t("progress.review")}</span><b /><span><i>3</i> {t("progress.result")}</span></div>
      <div className="section-heading"><div><p className="page-eyebrow">{bookingRef}</p><h2 id="return-form-heading">{step === "capture" ? t("capture.heading") : t("review.heading")}</h2><p>{step === "capture" ? t("capture.description") : t("review.description")}</p></div></div>
      <ApiErrorNotice error={error} />

      {step === "capture" ? <div className="return-capture">
      <div className="form-grid"><label>
        {t("capture.endOdometer")}
        <input
          type="number"
          required
          min={0}
          value={odometer}
          onChange={(e) => setOdometer(e.target.value)}
        />
      </label>

      <label>
        {t("capture.fuelLevel")}
        <input
          type="number"
          required
          min={0}
          max={100}
          value={fuel}
          onChange={(e) => setFuel(e.target.value)}
        />
      </label></div>

      <fieldset className="condition-fieldset"><legend>{t("capture.conditionLegend")}</legend><label className="checkbox-label check-card">
        <input
          type="checkbox"
          checked={cleanlinessOk}
          onChange={(e) => setCleanlinessOk(e.target.checked)}
        />
        {t("capture.cleanlinessOk")}
      </label>

      <label className="checkbox-label check-card">
        <input
          type="checkbox"
          checked={damageReported}
          onChange={(e) => setDamageReported(e.target.checked)}
        />
        {t("capture.damageReported")}
      </label>

      <label className="checkbox-label check-card">
        <input
          type="checkbox"
          checked={technicalWarning}
          onChange={(e) => setTechnicalWarning(e.target.checked)}
        />
        {t("capture.technicalWarning")}
      </label></fieldset>

      <label>
        {t("capture.notes")}
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} rows={3} />
      </label></div> : preview && <div className="return-review" aria-live="polite">
        <dl className="review-facts"><div><dt>{t("review.odometer")}</dt><dd>{formatNumber(Number(odometer))} km</dd></div><div><dt>{t("review.fuel")}</dt><dd>{fuel}%</dd></div><div><dt>{t("review.cleanliness")}</dt><dd>{cleanlinessOk ? t("review.cleanlinessAccepted") : t("review.cleanlinessFollowUp")}</dd></div><div><dt>{t("review.damage")}</dt><dd>{damageReported ? t("review.damageReported") : t("review.damageNone")}</dd></div><div><dt>{t("review.technicalWarning")}</dt><dd>{technicalWarning ? t("review.technicalWarningReported") : t("review.technicalWarningNone")}</dd></div></dl>
        <div className={`impact-preview ${preview.attention_reasons.length > 0 ? "impact-warning" : "impact-ready"}`}>
          <Icon name={preview.attention_reasons.length > 0 ? "alert" : "check"} />
          <div>
            <strong>{t("review.expectedState")} <StatusBadge status={preview.resulting_vehicle_status} label={t(`fleet:statuses.${preview.resulting_vehicle_status}`, { defaultValue: preview.resulting_vehicle_status })} /></strong>
            <p>{t(`review.reasonCodes.${preview.status_reason_code}`, {
              defaultValue: preview.status_reason,
              threshold_km:
                typeof preview.status_reason_params.threshold_km === "number"
                  ? formatNumber(preview.status_reason_params.threshold_km)
                  : undefined,
            })}</p>
            <details className="evidence-disclosure">
              <summary>{t("common:actions.technicalDetails")}</summary>
              <pre className="evidence-block">{preview.status_reason}</pre>
            </details>
          </div>
        </div>
        {preview.odometer_regression && (
          <p className="error" role="alert">
            {t("review.odometerRegressionWarning", {
              submitted: formatNumber(preview.submitted_odometer_km),
              canonical: formatNumber(preview.canonical_odometer_km),
            })}
          </p>
        )}
        {preview.next_booking_risk && (
          <p className={preview.next_booking_risk.at_risk ? "error" : undefined} role={preview.next_booking_risk.at_risk ? "alert" : undefined}>
            {t(preview.next_booking_risk.at_risk ? "review.nextBookingRisk" : "review.nextBookingLowRisk", {
              ref: preview.next_booking_risk.booking_ref,
              when: formatDateTime(preview.next_booking_risk.starts_at),
            })}
          </p>
        )}
        <ul className="commit-list"><li><Icon name="check" /> {t("review.commitList.inspection")}</li><li><Icon name="check" /> {t("review.commitList.updateAtomic")}</li><li><Icon name="check" /> {t("review.commitList.queueAutomation")}</li></ul>
      </div>}

      <div className="form-actions">
        {step === "review" && <button className="button button-secondary" type="button" onClick={() => setStep("capture")} disabled={submitting}><Icon name="arrow-left" /> {t("review.editDetails")}</button>}
        <button className="button button-primary" type="submit" disabled={submitting || previewing}>
          {step === "capture"
            ? previewing
              ? t("capture.evaluating")
              : t("capture.reviewReturn")
            : submitting
              ? t("review.registering")
              : t("review.confirmReturn")}{" "}
          {step === "capture" && !previewing && <Icon name="chevron" />}
        </button>
      </div>
    </form>
  );
}
