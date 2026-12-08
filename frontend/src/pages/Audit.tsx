import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import type { AuditEvent, Page } from "../api/types";
import { useAuth } from "../context/AuthContext";
import { brusselsDayStartIso, brusselsNextDayStartIso } from "../i18n/brusselsDateTime";
import { useLocaleFormat } from "../i18n/format";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "../components/PageChrome";
import { Pagination } from "../components/Pagination";
import { Icon } from "../components/Icons";

function humanizeField(field: string): string {
  const spaced = field.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function shortRef(id: string): string {
  return `AUD-${id.slice(0, 8).toUpperCase()}`;
}

function actionLabel(t: (key: string, options?: Record<string, unknown>) => string, action: string): string {
  return t(`actions.${action}`, { defaultValue: action.replace(/_/g, " ") });
}

function ChangeDiff({ before, after, t }: { before: Record<string, unknown> | null; after: Record<string, unknown> | null; t: (key: string, options?: Record<string, unknown>) => string }) {
  if (!before && !after) return <p className="table-subtext">{t("noChangeDetail")}</p>;
  const lines = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])]
    .filter((key) => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]))
    .slice(0, 3)
    .map((key) => {
      const field = t(`fields.${key}`, { defaultValue: humanizeField(key) });
      const b = before?.[key];
      const a = after?.[key];
      if (b === undefined) return t("diff.setTo", { field, value: JSON.stringify(a) });
      if (a === undefined) return t("diff.was", { field, value: JSON.stringify(b) });
      return t("diff.changed", { field, before: JSON.stringify(b), after: JSON.stringify(a) });
    });
  return lines.length ? <ul className="change-diff">{lines.map((line) => <li key={line}>{line}</li>)}</ul> : <p className="table-subtext">{t("noFieldChange")}</p>;
}

interface EventGroup { correlationId: string; primary: AuditEvent; related: AuditEvent[]; }

function OperationTrace({ events, t }: { events: AuditEvent[]; t: (key: string, options?: Record<string, unknown>) => string }) {
  const actions = new Set(events.map((event) => event.action));
  const isReturn = actions.has("return_registered");
  if (!isReturn) return null;
  const steps = [
    { key: "return", complete: isReturn },
    { key: "vehicle", complete: actions.has("vehicle_status_changed") },
    { key: "outbox", complete: isReturn },
    { key: "delivery", complete: actions.has("n8n_return_followup_recorded") },
  ];
  return <section className="panel operation-trace" aria-labelledby="operation-trace-title">
    <div><p className="page-eyebrow">{t("trace.eyebrow")}</p><h2 id="operation-trace-title">{t("trace.title")}</h2><p>{t("trace.description")}</p></div>
    <ol>{steps.map((step, index) => <li className={step.complete ? "is-complete" : "is-pending"} key={step.key}><span>{step.complete ? <Icon name="check" /> : index + 1}</span><div><strong>{t(`trace.steps.${step.key}.title`)}</strong><small>{t(`trace.steps.${step.key}.${step.complete ? "complete" : "pending"}`)}</small></div></li>)}</ol>
  </section>;
}

export function Audit() {
  const { t } = useTranslation("audit");
  const { formatDateTime } = useLocaleFormat();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState<Page<AuditEvent> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const action = searchParams.get("action") ?? "";
  const actor = searchParams.get("actor") ?? "";
  const entityRef = searchParams.get("entity_ref") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const correlationId = searchParams.get("correlation_id") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  function updateParams(updates: Record<string, string | number | null>) {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") next.delete(key);
      else next.set(key, String(value));
    });
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    if (user?.role !== "operations_manager") return;
    setEvents(null);
    setError(null);
    const params = new URLSearchParams({ page: String(page), page_size: "25" });
    if (action) params.set("action", action);
    if (actor) params.set("actor_label", actor);
    if (entityRef) params.set("entity_ref", entityRef);
    if (correlationId) params.set("correlation_id", correlationId);
    // Date filters are Brussels calendar days, not UTC midnight boundaries.
    if (from) params.set("occurred_from", brusselsDayStartIso(from));
    if (to) params.set("occurred_to", brusselsNextDayStartIso(to));
    const controller = new AbortController();
    api
      .get<Page<AuditEvent>>(`/api/v1/audit?${params.toString()}`, { signal: controller.signal })
      .then(setEvents)
      .catch(() => {
        if (!controller.signal.aborted) setError(t("unavailable"));
      });
    return () => controller.abort();
  }, [action, actor, correlationId, entityRef, from, page, t, to, user]);

  const groups = useMemo<EventGroup[]>(() => {
    const byCorrelation = new Map<string, AuditEvent[]>();
    for (const event of events?.items ?? []) byCorrelation.set(event.correlation_id, [...(byCorrelation.get(event.correlation_id) ?? []), event]);
    return [...byCorrelation.entries()].map(([id, grouped]) => ({ correlationId: id, primary: grouped[0], related: grouped.slice(1) }));
  }, [events]);

  if (user?.role !== "operations_manager") return <div className="page"><PageHeader eyebrow={t("eyebrow")} title={t("title")} description={t("managerOnly")} /><p>{t("managerOnlyDetail")}</p></div>;

  return <div className="page">
    <PageHeader eyebrow={t("eyebrow")} title={t("title")} description={t("description")} />
    <form className="filters" aria-label={t("title")} onSubmit={(event) => event.preventDefault()}>
      <label>{t("actionFilterLabel")}<input type="search" value={action} onChange={(e) => updateParams({ action: e.target.value, page: 1 })} placeholder={t("actionFilterPlaceholder")} /></label>
      <label>{t("actorFilterLabel")}<input type="search" value={actor} onChange={(e) => updateParams({ actor: e.target.value, page: 1 })} placeholder={t("actorFilterPlaceholder")} /></label>
      <label>{t("entityFilterLabel")}<input type="search" value={entityRef} onChange={(e) => updateParams({ entity_ref: e.target.value, page: 1 })} placeholder={t("entityFilterPlaceholder")} /></label>
      <label>{t("fromFilterLabel")}<input type="date" value={from} onChange={(e) => updateParams({ from: e.target.value, page: 1 })} /></label>
      <label>{t("toFilterLabel")}<input type="date" value={to} onChange={(e) => updateParams({ to: e.target.value, page: 1 })} /></label>
    </form>
    {correlationId && events && <OperationTrace events={events.items} t={t} />}
    {correlationId && <p className="quiet-empty" role="status">{t("relatedFilterActive", { count: events?.total ?? 0 })} <button type="button" className="link-button" onClick={() => updateParams({ correlation_id: null, page: 1 })}>{t("clearFilter")}</button></p>}
    {error && <ErrorState message={error} />}
    {!error && !events && <LoadingState label={t("loading")} />}
    {events && events.items.length === 0 && <EmptyState icon="audit" title={t("empty")} detail={t("emptyDetail")} />}
    {groups.length > 0 && <div className="table-shell audit-shell">
      <div className="table-meta"><span>{t("count", { count: events!.total })}</span><span>{t("storedRendered")}</span></div>
      <ul className="audit-group-list">
        {groups.map((group) => {
          const e = group.primary;
          const isExpanded = expanded[group.correlationId] ?? false;
          return <li key={group.correlationId} className="audit-group panel">
            <div className="audit-group-summary">
              <div className="audit-group-heading"><strong>{actionLabel(t, e.action)}</strong><span className="table-subtext">{formatDateTime(e.occurred_at)}</span></div>
              <div className="audit-group-meta"><span><strong>{e.actor_label}</strong> <small className="table-subtext">{t(`actorTypes.${e.actor_type}`, { defaultValue: e.actor_type })}</small></span>{e.entity_link ? <Link to={e.entity_link}>{e.entity_ref ?? e.entity_type}</Link> : <span>{e.entity_ref ?? e.entity_type}</span>}</div>
              <ChangeDiff before={e.before} after={e.after} t={t} />
              <div className="audit-group-actions">
                {group.related.length > 0 && <button type="button" className="link-button" onClick={() => setExpanded((current) => ({ ...current, [group.correlationId]: !current[group.correlationId] }))}>{isExpanded ? t("hideTechnicalEvents") : t("showTechnicalEvents", { count: group.related.length })}</button>}
                {!correlationId && <button type="button" className="link-button" onClick={() => updateParams({ correlation_id: group.correlationId, page: 1 })}>{t("viewRelatedEvents")}</button>}
              </div>
            </div>
            <details className="evidence-disclosure"><summary>{t("technicalDetails")}</summary><dl className="detail-grid audit-technical-grid"><div><dt>{t("reference")}</dt><dd>{shortRef(e.id)}</dd></div><div><dt>{t("fullReference")}</dt><dd className="mono">{e.id}</dd></div><div><dt>{t("correlationId")}</dt><dd className="mono">{e.correlation_id}</dd></div></dl><pre className="evidence-block">{JSON.stringify({ before: e.before, after: e.after, metadata: e.metadata }, null, 2)}</pre></details>
            {isExpanded && group.related.length > 0 && <ul className="audit-related-list">{group.related.map((related) => <li key={related.id}><div className="audit-group-heading"><strong>{actionLabel(t, related.action)}</strong><span className="table-subtext">{formatDateTime(related.occurred_at)}</span></div><ChangeDiff before={related.before} after={related.after} t={t} /><details className="evidence-disclosure"><summary>{t("technicalDetails")}</summary><pre className="evidence-block">{JSON.stringify({ before: related.before, after: related.after, metadata: related.metadata }, null, 2)}</pre></details></li>)}</ul>}
          </li>;
        })}
      </ul>
      <Pagination page={events!.page} totalPages={events!.total_pages} onPageChange={(nextPage) => updateParams({ page: nextPage })} />
    </div>}
  </div>;
}
