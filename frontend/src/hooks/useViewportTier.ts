import { useEffect, useState } from "react";

export type ViewportTier = "wide" | "standard" | "mobile";

// Breakpoints reuse the app's existing, already-measured layout thresholds (see
// styles.css): 700px is where the sidebar collapses into the mobile bottom nav, and
// 1440px is the largest width in the project's own responsive test matrix -- chosen as
// the "extra-wide desktop" floor rather than an arbitrary new number.
const MOBILE_QUERY = "(max-width: 700px)";
const WIDE_QUERY = "(min-width: 1440px)";

function computeTier(): ViewportTier {
  if (typeof window === "undefined") return "standard";
  if (window.matchMedia(MOBILE_QUERY).matches) return "mobile";
  if (window.matchMedia(WIDE_QUERY).matches) return "wide";
  return "standard";
}

export function useViewportTier(): ViewportTier {
  const [tier, setTier] = useState<ViewportTier>(computeTier);

  useEffect(() => {
    const mobile = window.matchMedia(MOBILE_QUERY);
    const wide = window.matchMedia(WIDE_QUERY);
    const update = () => setTier(computeTier());
    mobile.addEventListener("change", update);
    wide.addEventListener("change", update);
    update();
    return () => {
      mobile.removeEventListener("change", update);
      wide.removeEventListener("change", update);
    };
  }, []);

  return tier;
}
