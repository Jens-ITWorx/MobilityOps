import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "../components/Icons";
import { PageHeader } from "../components/PageChrome";
import { useDemoGuide } from "../context/DemoGuideContext";
import { PRODUCT_NAME } from "../product";

const HIGHLIGHTS: Array<{ id: "return" | "quality" | "knowledge"; to: string; icon: IconName }> = [
  { id: "return", to: "/bookings/BK-DEMO-RETURN", icon: "bookings" },
  { id: "quality", to: "/data-quality/DQ-DEMO-DUPLICATE", icon: "quality" },
  { id: "knowledge", to: "/knowledge", icon: "knowledge" },
];

export function Highlights() {
  const { t } = useTranslation("demo");
  const { openGuide } = useDemoGuide();

  return (
    <div className="page recruiter-highlights">
      <PageHeader
        eyebrow={t("highlights.eyebrow")}
        title={t("highlights.title")}
        description={t("highlights.description", { productName: PRODUCT_NAME })}
      />

      <ol className="highlight-grid">
        {HIGHLIGHTS.map((highlight, index) => (
          <li key={highlight.id} className="panel highlight-card">
            <div className="highlight-card-top">
              <span className="highlight-number">0{index + 1}</span>
              <span className="highlight-duration"><Icon name="clock" /> {t("highlights.duration")}</span>
            </div>
            <span className="highlight-icon"><Icon name={highlight.icon} /></span>
            <h2>{t(`highlights.${highlight.id}.title`)}</h2>
            <p>{t(`highlights.${highlight.id}.body`)}</p>
            <div className="highlight-proof">
              <strong>{t("highlights.proofLabel")}</strong>
              <span>{t(`highlights.${highlight.id}.proof`)}</span>
            </div>
            <Link className="button button-primary" to={highlight.to}>
              {t("highlights.open")} <Icon name="chevron" />
            </Link>
          </li>
        ))}
      </ol>

      <section className="panel highlights-next">
        <div>
          <p className="page-eyebrow">{t("highlights.proofLabel")}</p>
          <h2>{t("highlights.storyTitle")}</h2>
          <p>{t("highlights.storyBody")}</p>
        </div>
        <div className="highlights-next-actions">
          <Link className="button button-primary" to="/about">{t("highlights.storyButton")} <Icon name="chevron" /></Link>
          <button type="button" className="button button-secondary" onClick={openGuide}><Icon name="spark" /> {t("highlights.fullTourButton")}</button>
        </div>
      </section>
    </div>
  );
}
