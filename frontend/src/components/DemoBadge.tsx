import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { useDemoManifest } from "../context/DemoManifestContext";
import { useLocaleFormat } from "../i18n/format";
import { Icon } from "./Icons";

export function DemoBadge() {
  const { t } = useTranslation("demo");
  const { formatDateTime } = useLocaleFormat();
  const { manifest } = useDemoManifest();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="demo-badge" ref={boxRef}>
      <button
        type="button"
        className="demo-badge-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="shield" />
        <span>{t("badge.trigger")}</span>
      </button>
      {open && (
        <div className="demo-badge-popover" role="dialog" aria-label={t("badge.dialogLabel")}>
          <button type="button" className="icon-button demo-badge-close" onClick={() => setOpen(false)} aria-label={t("badge.close")}>
            <Icon name="x" />
          </button>
          <p>
            {manifest ? (
              <Trans i18nKey="badge.orgIntro" t={t} values={{ orgName: manifest.organization_name }} components={{ strong: <strong /> }} />
            ) : (
              t("badge.orgIntroFallback")
            )}
          </p>
          <p>{t("badge.realWorkflows")}</p>
          {manifest && (
            <p className="demo-badge-reset">
              <Trans
                i18nKey="badge.lastReset"
                t={t}
                values={{ when: manifest.last_reset_at ? formatDateTime(manifest.last_reset_at) : t("badge.unknown") }}
                components={{ strong: <strong /> }}
              />
            </p>
          )}
          <Link to="/about" onClick={() => setOpen(false)}>
            {t("badge.aboutLink")} <Icon name="chevron" />
          </Link>
        </div>
      )}
    </div>
  );
}
