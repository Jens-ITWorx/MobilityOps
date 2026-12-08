import type { DemoManifest } from "../api/types";

export interface DemoGuideStep {
  id: string;
  /** Resolves the route to link to, using live manifest data where a scenario supplies
   * a concrete record (booking/issue ref) instead of hardcoding one that could drift. */
  route: (manifest: DemoManifest | null) => string;
  /** CSS selector for the on-page element this step is about. After navigating, the guide
   * scrolls it into view, moves keyboard focus to it and applies a brief highlight -- this
   * only works because the target already carries a stable id/class in the page itself, so
   * a missing target (selector not found post-navigation) is a silent no-op, never an error. */
  target?: string;
}

export const DEMO_GUIDE_STEPS: DemoGuideStep[] = [
  { id: "understand-state", route: () => "/dashboard", target: "#attention-heading" },
  {
    id: "open-booking",
    route: (manifest) =>
      manifest?.scenarios.find((s) => s.id === "return-anomaly")?.start_path ?? "/bookings/BK-DEMO-RETURN",
    target: ".record-surface",
  },
  {
    id: "process-return",
    route: (manifest) =>
      manifest?.scenarios.find((s) => s.id === "return-anomaly")?.start_path ?? "/bookings/BK-DEMO-RETURN",
    target: "#return-form-heading",
  },
  // The new issue is listed among seeded ones with earlier due dates, so open the queue
  // filtered to odometer regressions rather than promising it sits at the top.
  { id: "handle-quality-issue", route: () => "/data-quality?rule_type=odometer_regression", target: ".table-shell" },
  {
    id: "merge-duplicate",
    route: (manifest) =>
      manifest?.scenarios.find((s) => s.id === "duplicate-customer")?.start_path ?? "/data-quality/DQ-DEMO-DUPLICATE",
    target: "#compare-heading",
  },
  { id: "ask-knowledge", route: () => "/knowledge", target: "#ask-heading" },
  { id: "check-automation-audit", route: () => "/automation", target: ".integration-cards" },
  { id: "review-real-vs-simulated", route: () => "/about", target: ".engineering-hero" },
];
