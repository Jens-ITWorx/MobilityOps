import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { describeApiError, type ApiErrorInfo } from "../api/errorMessages";
import type { GroundedAnswer, KnowledgeHealth } from "../api/types";
import { Icon } from "../components/Icons";
import { ApiErrorNotice, PageHeader } from "../components/PageChrome";
import { useLocaleFormat } from "../i18n/format";
import { PRODUCT_NAME } from "../product";

interface Exchange {
  question: string;
  answer: GroundedAnswer;
  durationMs: number;
  feedback: boolean | null;
  feedbackSaving: boolean;
}

function isOpaqueVersion(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value);
}

function sourceDisplayTitle(title: string, t: (key: string, options?: Record<string, unknown>) => string): string {
  const base = title.replace(/\.md$/i, "");
  const fallback = base.split(/[-_]/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  return t(`sourceTitles.${base}`, { defaultValue: fallback });
}

export function Knowledge() {
  const { t, i18n } = useTranslation(["knowledge", "errors"]);
  const { formatDateTime, formatNumber } = useLocaleFormat();
  const [status, setStatus] = useState<KnowledgeHealth | null>(null);
  const [statusSettled, setStatusSettled] = useState(false);
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);

  const language = i18n.language as "nl-BE" | "en-GB" | "fr-BE";

  useEffect(() => {
    setStatusSettled(false);
    const controller = new AbortController();
    api
      .get<KnowledgeHealth>(`/api/v1/knowledge/status?language=${language}`, { signal: controller.signal })
      .then(setStatus)
      .catch(() => {
        if (!controller.signal.aborted) setStatus(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setStatusSettled(true);
      });
    return () => controller.abort();
  }, [language]);

  async function ask(questionText: string) {
    setError(null);
    setSubmitting(true);
    setLoadingStage(0);
    const sourceTimer = window.setTimeout(() => setLoadingStage(1), 900);
    const evidenceTimer = window.setTimeout(() => setLoadingStage(2), 2600);
    const startedAt = performance.now();
    try {
      const answer = await api.post<GroundedAnswer>("/api/v1/knowledge/questions", {
        question: questionText,
        language,
      });
      setExchanges((previous) => [{
        question: questionText,
        answer,
        durationMs: Math.round(performance.now() - startedAt),
        feedback: null,
        feedbackSaving: false,
      }, ...previous]);
      setQuestion("");
    } catch (err) {
      setError(describeApiError(t, err, "askFailed"));
    } finally {
      window.clearTimeout(sourceTimer);
      window.clearTimeout(evidenceTimer);
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;
    await ask(question);
  }

  async function sendFeedback(correlationId: string, helpful: boolean) {
    setExchanges((previous) => previous.map((exchange) =>
      exchange.answer.correlation_id === correlationId
        ? { ...exchange, feedbackSaving: true }
        : exchange,
    ));
    try {
      await api.post("/api/v1/knowledge/feedback", { correlation_id: correlationId, helpful });
      setExchanges((previous) => previous.map((exchange) =>
        exchange.answer.correlation_id === correlationId
          ? { ...exchange, feedback: helpful, feedbackSaving: false }
          : exchange,
      ));
    } catch (err) {
      setError(describeApiError(t, err, "feedbackFailed"));
      setExchanges((previous) => previous.map((exchange) =>
        exchange.answer.correlation_id === correlationId
          ? { ...exchange, feedbackSaving: false }
          : exchange,
      ));
    }
  }

  const providerLabel = !statusSettled
    ? t("providerChecking")
    : status?.provider === "ragcore"
      ? t("providerRagcore")
      : status?.provider === "demo"
        ? t("providerDemo")
        : t("providerUnavailable");
  const suggestedQuestions = t("suggestedQuestions", { returnObjects: true, defaultValue: [] }) as string[];
  const failureReasons = Object.entries(status?.reported_failures_by_status ?? {})
    .filter(([, count]) => count > 0)
    .map(([code, count]) => {
      const reason = code === "429" ? t("statistics.reasonRateLimited") : code === "network" ? t("statistics.reasonNetwork") : t("statistics.reasonHttp", { code });
      return `${reason} × ${formatNumber(count)}`;
    })
    .join(", ");

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description", { provider: providerLabel.toLowerCase() })}
      />
      {!statusSettled && (
        <div className="knowledge-status is-loading" role="status">
          <span className="health-orb" />
          <div><strong>{t("statusChecking")}</strong><span>{t("statusCheckingDetail")}</span></div>
        </div>
      )}
      {statusSettled && status && (
        <div className="knowledge-status">
          <span className={`health-orb ${status.available ? "is-healthy" : "is-down"}`} />
          <div>
            <strong>{providerLabel}</strong>
            <span>
              {status.available ? t("statusAvailable") : t("statusUnavailable")} ·{" "}
              {status.document_count === null
                ? t("proceduresAvailable", { count: status.source_document_count })
                : t("proceduresIndexed", { count: status.document_count })}
            </span>
          </div>
          <details className="knowledge-diagnostics"><summary>{t("technicalDetails")}</summary><small>{status.collection} · {status.detail}</small></details>
        </div>
      )}
      {statusSettled && !status && (
        <div className="knowledge-status" role="status">
          <span className="health-orb is-down" />
          <div><strong>{t("statusUnavailable")}</strong><span>{t("unavailableBody")}</span></div>
        </div>
      )}
      {statusSettled && status?.provider === "demo" && (
        <p className="knowledge-provider-note"><Icon name="shield" /> {t("providerNote")}</p>
      )}
      {statusSettled && status?.provider === "ragcore" && (
        <div className="knowledge-index-evidence" role="status">
          <p className="knowledge-statistics-scope">{t("statistics.scope")}</p>
          <div><strong>{status.document_count ?? "—"}</strong><span>{t("statistics.verifiedIndexed")}</span></div>
          <div><strong>{status.source_document_count}</strong><span>{t("statistics.sourceDocuments")}</span></div>
          <div>
            <strong>{status.reported_synced_document_count ?? "—"}</strong>
            <span>{t("statistics.reportedSynced")}</span>
          </div>
          <div>
            <strong>{status.reported_failed_document_count ?? "—"}</strong>
            <span>{t("statistics.reportedFailed")}</span>
          </div>
          {failureReasons && <p className="knowledge-sync-failure-reasons">{t("statistics.failureReasons", { reasons: failureReasons })}</p>}
          <p>
            {status.last_sync_at
              ? t("statistics.lastSync", { when: formatDateTime(status.last_sync_at) })
              : t("statistics.noSyncReport")}
          </p>
        </div>
      )}

      <form className="panel knowledge-form" onSubmit={handleSubmit} aria-labelledby="ask-heading">
        <div className="ask-heading">
          <span><Icon name="spark" /></span>
          <div><h2 id="ask-heading">{t("askHeading")}</h2><p>{t("askSubheading")}</p></div>
        </div>
        <label htmlFor="knowledge-question" className="visually-hidden">{t("questionLabel")}</label>
        <div className="knowledge-input-row">
          <input
            id="knowledge-question"
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={t("questionPlaceholder")}
            minLength={3}
            maxLength={1000}
            required
          />
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? t("asking") : t("ask")}{!submitting && <Icon name="chevron" />}
          </button>
        </div>
        <ApiErrorNotice error={error} />
        {submitting && <div className="knowledge-progress" role="status" aria-live="polite">
          {["retrieving", "checking", "composing"].map((stage, index) => <span className={index <= loadingStage ? "is-active" : ""} key={stage}>{index < loadingStage ? <Icon name="check" /> : <i />}{t(`progress.${stage}`)}</span>)}
        </div>}
        <div className="knowledge-suggestions">
          <span>{t("suggestedLabel")}</span>
          {suggestedQuestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="suggestion-chip"
              onClick={() => ask(suggestion)}
              disabled={submitting}
            >{suggestion}</button>
          ))}
        </div>
      </form>

      {exchanges.length === 0 && !error && (
        <div className="knowledge-empty">
          <span><Icon name="knowledge" /></span>
          <h2>{t("emptyTitle")}</h2>
          <p>{t("emptyDescription", { productName: PRODUCT_NAME })}</p>
          <div className="retrieval-flow" aria-hidden="true">
            <span>{t("retrievalFlow.question")}</span><i />
            <span>{providerLabel}</span><i />
            <span>{t("retrievalFlow.sources")}</span><i />
            <span>{t("retrievalFlow.answer")}</span>
          </div>
        </div>
      )}

      <ul className="exchange-list">
        {exchanges.map((exchange) => (
          <li key={exchange.answer.correlation_id} className="panel exchange">
            <p className="exchange-question"><strong>{t("questionLabelExchange")}</strong> {exchange.question}</p>
            <p className={`evidence-state evidence-${exchange.answer.evidence_state}`}>
              {t(`evidenceStates.${exchange.answer.evidence_state}`)}
            </p>
            <p className="exchange-timing">
              {t("answeredIn", { seconds: (exchange.durationMs / 1000).toFixed(1) })}
            </p>
            {exchange.answer.evidence_state === "unavailable"
              ? <p>{t("unavailableBody")}</p>
              : <p>{exchange.answer.answer}</p>}

            {exchange.answer.sources.length > 0 && (
              <ul className="source-cards source-cards-collapsed">
                {exchange.answer.sources.map((source, sourceIndex) => (
                  <li key={`${source.title}-${source.section}-${source.excerpt}`} className="source-card">
                    <details open={sourceIndex === 0}>
                      <summary>
                        <span className="source-number">{sourceIndex + 1}</span>
                        <span className="source-title">{sourceDisplayTitle(source.title, t)}</span>
                        {source.section && <span className="source-section">{source.section}</span>}
                      </summary>
                      <p className="source-excerpt">{source.excerpt}</p>
                      <p className="source-version">
                        {isOpaqueVersion(source.version)
                          ? t("sourceTechnicalVersion")
                          : t("sourceVersion", { version: source.version })}
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
            )}
            <div className="knowledge-feedback" aria-label={t("feedbackLabel")}>
              <span>{exchange.feedback === null ? t("feedbackPrompt") : t("feedbackThanks")}</span>
              <button
                type="button"
                className={exchange.feedback === true ? "is-selected" : ""}
                disabled={exchange.feedbackSaving}
                aria-pressed={exchange.feedback === true}
                onClick={() => sendFeedback(exchange.answer.correlation_id, true)}
              >{t("feedbackHelpful")}</button>
              <button
                type="button"
                className={exchange.feedback === false ? "is-selected" : ""}
                disabled={exchange.feedbackSaving}
                aria-pressed={exchange.feedback === false}
                onClick={() => sendFeedback(exchange.answer.correlation_id, false)}
              >{t("feedbackNotHelpful")}</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
