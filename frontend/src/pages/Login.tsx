import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useDemoManifest } from "../context/DemoManifestContext";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import type { Role } from "../api/types";
import { BrandMark, Icon } from "../components/Icons";
import { PRODUCT_NAME } from "../product";

export function Login() {
  const { t } = useTranslation(["auth", "common"]);
  const { loginAs, loginWithPassword, loading, demoMode, oidcEnabled, oidcProviderName } = useAuth();
  const {
    manifest,
    loading: manifestLoading,
    error: manifestError,
    refresh: refreshManifest,
  } = useDemoManifest();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleLogin(role: Role, destination = "/dashboard") {
    setError(null);
    try {
      await loginAs(role);
      navigate(destination);
    } catch {
      setError(t("loginFailed"));
    }
  }

  async function handlePasswordLogin(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await loginWithPassword(email, password);
      navigate("/dashboard");
    } catch {
      setError(t("passwordLoginFailed"));
    }
  }

  async function handleGuidedDemo() {
    if (manifestLoading || manifestError || !manifest?.guide_available) return;
    await handleLogin("operations_manager", "/dashboard?guide=start");
  }

  const orgName = manifest?.organization_name ?? t("common:orgName");
  const description = t("defaultDescription", { productName: PRODUCT_NAME });
  const guidedDemoReady = manifest?.guide_available === true;

  return (
    <main className="login-shell">
      <section className="login-story" aria-labelledby="product-name">
        <div className="brand-lockup login-brand">
          <BrandMark className="brand-mark" />
          <div><strong>{PRODUCT_NAME}</strong><span>{t("brandTagline")}</span></div>
        </div>
        <div className="login-message">
          <p className="eyebrow">{t("orgLine", { orgName })}</p>
          <h1 id="product-name">{t("headline1")}<br />{t("headline2")}</h1>
          <p>{description}</p>
        </div>
        <div className="control-illustration" aria-hidden="true">
          <div className="illustration-orbit orbit-one"><span /></div>
          <div className="illustration-orbit orbit-two"><span /></div>
          <div className="illustration-core"><BrandMark /></div>
          <span className="illustration-node node-one"><Icon name="fleet" /></span>
          <span className="illustration-node node-two"><Icon name="bookings" /></span>
          <span className="illustration-node node-three"><Icon name="quality" /></span>
        </div>
        <p className="login-footnote"><Icon name="shield" /> {t("footnote")}</p>
      </section>

      <section className="login-access" aria-labelledby="login-heading">
        <div className="login-panel">
          <div className="login-panel-top">
            <p className="page-eyebrow">{t("accessEyebrow")}</p>
            <LanguageSwitcher />
          </div>
          <h2 id="login-heading">{t("accessHeading")}</h2>
          <p className="login-intro">{t("accessIntro")}</p>
          {error && <p className="error" role="alert">{error}</p>}

          {demoMode ? <><button
            type="button"
            className="button button-primary login-guide-cta"
            disabled={loading}
            onClick={() => handleLogin("operations_manager", "/highlights")}
          >
            <Icon name="spark" />
            {t("startRecruiterTour")}
          </button>

          <button
            type="button"
            className="button button-secondary login-full-demo"
            disabled={loading || manifestLoading || manifestError || !guidedDemoReady}
            onClick={handleGuidedDemo}
          >
            {t("startGuidedDemo")}
          </button>

          {manifestLoading && (
            <p className="login-guide-status" role="status">{t("guidedDemoChecking")}</p>
          )}
          {!manifestLoading && (manifestError || !guidedDemoReady) && (
            <div className="login-guide-status is-unavailable" role={manifestError ? "alert" : "status"}>
              <span>{t(manifestError ? "guidedDemoManifestUnavailable" : "guidedDemoNotReady")}</span>
              <button type="button" className="link-button" onClick={refreshManifest}>
                {t("guidedDemoRetry")}
              </button>
            </div>
          )}

          <div className="login-options">
            <button type="button" aria-label={t("exploreAsOperationsManager")} disabled={loading} onClick={() => handleLogin("operations_manager")}>
              <span className="role-icon"><Icon name="activity" /></span>
              <span><strong>{t("exploreAsOperationsManager")}</strong><small>{t("exploreAsOperationsManagerDetail")}</small></span>
              <Icon name="chevron" />
            </button>
            <button type="button" aria-label={t("exploreAsRentalEmployee")} disabled={loading} onClick={() => handleLogin("rental_employee")}>
              <span className="role-icon"><Icon name="user" /></span>
              <span><strong>{t("exploreAsRentalEmployee")}</strong><small>{t("exploreAsRentalEmployeeDetail")}</small></span>
              <Icon name="chevron" />
            </button>
          </div></> : <form className="login-options" onSubmit={handlePasswordLogin}>
            <label>{t("emailLabel")}<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>{t("passwordLabel")}<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>
            <button type="submit" className="button button-primary" disabled={loading}>{t("signIn")}</button>
          </form>}
          {oidcEnabled && <>
            <div className="login-divider"><span>{t("or")}</span></div>
            <a className="button login-oidc" href="/api/v1/auth/oidc/login">
              <Icon name="shield" />
              {t("signInWithOrganization", { provider: oidcProviderName })}
            </a>
          </>}
          <div className="access-note"><Icon name="shield" /><p><strong>{t("safeByDesignTitle")}</strong><span>{t("safeByDesignDetail")}</span></p></div>
        </div>
      </section>
    </main>
  );
}
