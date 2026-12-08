import type { IntegrationStatus } from "../api/types";

// Plain-language status per section 12 of the demo brief: a visitor shouldn't have to
// decode raw backend state strings to tell whether an integration is actually working.
// `statusClass` maps onto an existing `.status-*` CSS modifier so the badge keeps
// correct colour-coding; `labelKey` resolves to a localized label via the
// `integrations:statusLabels.*` namespace (see i18n/locales/*/integrations.json).
export const N8N_STATE_META: Record<IntegrationStatus["n8n"]["state"], { statusClass: string; labelKey: string }> = {
  disabled: { statusClass: "not_configured", labelKey: "notConnected" },
  unavailable: { statusClass: "unavailable", labelKey: "deliveryFailed" },
  degraded: { statusClass: "needs_attention", labelKey: "retryAvailable" },
  operational: { statusClass: "available", labelKey: "operational" },
  no_evidence: { statusClass: "no_events", labelKey: "prepared" },
};

export const MCP_STATE_META: Record<IntegrationStatus["mcp_hub"]["state"], { statusClass: string; labelKey: string }> = {
  not_configured: { statusClass: "not_configured", labelKey: "notConnected" },
  no_evidence: { statusClass: "no_events", labelKey: "prepared" },
  operational: { statusClass: "available", labelKey: "operational" },
};

// Maps the backend's canonical n8n workflow name (see n8n/workflows/MANIFEST.md) to a
// stable slug for localized display names in `integrations:workflows.names.*` — the
// backend name itself is a technical identifier, not something to show untranslated.
export const N8N_WORKFLOW_SLUGS: Record<string, string> = {
  "Fleet Ops — Vehicle Return Orchestration": "vehicleReturn",
  "Fleet Ops — Scheduled Data Quality Scan": "scheduledScan",
  "Fleet Ops — RAGcore Procedure Sync": "ragcoreSync",
  "Fleet Ops — Workflow Error Handler": "errorHandler",
};
