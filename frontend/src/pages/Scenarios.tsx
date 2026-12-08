import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useDemoManifest } from "../context/DemoManifestContext";
import { Icon } from "../components/Icons";
import { ErrorState, LoadingState, PageHeader } from "../components/PageChrome";

export function Scenarios() {
  const { t } = useTranslation("demo");
  const { manifest, loading, error, refresh } = useDemoManifest();
  const { user } = useAuth();

  function roleLabel(roles: string[]): string {
    const labels = roles.map((r) => t(`scenarios.roles.${r}`, { defaultValue: r }));
    return labels.length > 1 ? t("scenarios.roleOr", { a: labels[0], b: labels[1] }) : labels[0];
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("scenarios.eyebrow")}
        title={t("scenarios.title")}
        description={t("scenarios.description")}
      />

      {loading && <LoadingState label={t("scenarios.loading")} />}
      {!loading && error && <ErrorState message={t("scenarios.unavailable")} onRetry={refresh} />}

      {manifest && (
        <div className="scenario-grid">
          {manifest.scenarios.map((scenario) => {
            const canRun = !user || scenario.required_roles.includes(user.role);
            const blockedText = scenario.blocked_reason_code
              ? t(`scenarios.blockedReasons.${scenario.blocked_reason_code}`, {
                  resetHint: t("scenarios.blockedReasons.resetHint"),
                  ...scenario.blocked_reason_params,
                })
              : null;
            return (
              <article key={scenario.id} className="scenario-card">
                <header>
                  <h2>{t(`scenarios.items.${scenario.id}.title`)}</h2>
                  <span className={`badge ${scenario.ready ? "status-available" : "status-unavailable"}`}>
                    {scenario.ready ? t("scenarios.ready") : t("scenarios.notReady")}
                  </span>
                </header>
                <p className="scenario-problem">{t(`scenarios.items.${scenario.id}.problem`)}</p>
                <dl className="scenario-meta">
                  <div><dt>{t("scenarios.duration")}</dt><dd>{t("scenarios.durationValue", { minutes: scenario.estimated_minutes })}</dd></div>
                  <div><dt>{t("scenarios.role")}</dt><dd>{roleLabel(scenario.required_roles)}</dd></div>
                </dl>
                <p className="scenario-demonstrates"><strong>{t("scenarios.demonstrates")}</strong> {t(`scenarios.items.${scenario.id}.demonstrates`)}</p>
                {!scenario.ready && blockedText && (
                  <p className="scenario-blocked"><Icon name="alert" /> {blockedText}</p>
                )}
                {!canRun && (
                  <p className="scenario-blocked"><Icon name="alert" /> {t("scenarios.requiresRole", { roles: roleLabel(scenario.required_roles) })}</p>
                )}
                <Link
                  className={`button ${scenario.ready && canRun ? "button-primary" : "button-secondary"}`}
                  to={scenario.start_path}
                  aria-disabled={!scenario.ready || !canRun}
                  onClick={(event) => {
                    if (!scenario.ready || !canRun) event.preventDefault();
                  }}
                >
                  {t("scenarios.startScenario")} <Icon name="chevron" />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
