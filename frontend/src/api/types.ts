export type Role = "operations_manager" | "rental_employee";

export interface CurrentUser {
  public_ref: string;
  display_name: string;
  role: Role;
}

export interface SystemStatus {
  service: string;
  environment: string;
  demo_mode: boolean;
  knowledge_provider: string;
  oidc_enabled: boolean;
  oidc_provider_name: string | null;
}

export interface Vehicle {
  public_ref: string;
  make: string;
  model: string;
  model_year: number;
  registration_number: string;
  location: string;
  operational_status: string;
  odometer_km: number;
  next_service_km: number;
  active: boolean;
  attention: boolean;
  attention_reason: "blocked_status" | "service_due" | "data_quality" | null;
  service_remaining_km: number;
  next_booking_ref: string | null;
  next_booking_at: string | null;
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface BookingSummary {
  public_ref: string;
  customer_ref: string;
  vehicle_ref: string;
  starts_at: string;
  ends_at: string;
  status: string;
}

export interface Booking extends BookingSummary {
  start_odometer_km: number | null;
  end_odometer_km: number | null;
  requirements_complete: boolean;
  customer_name: string;
}

export interface BookingInspection {
  public_ref: string;
  type: string;
  odometer_km: number;
  fuel_level_percent: number;
  cleanliness_ok: boolean;
  damage_reported: boolean;
  technical_warning: boolean;
  notes: string | null;
  completed_at: string;
  completed_by: string | null;
}

export interface BookingDetail extends Booking {
  inspections: BookingInspection[];
  related_issue_refs: string[];
}

export interface CustomerOption {
  public_ref: string;
  display_name: string;
  email: string | null;
}

export interface AvailableVehicle {
  public_ref: string;
  make: string;
  model: string;
  registration_number: string;
  location: string;
  operational_status: string;
}

export interface CheckoutBookingResult {
  booking_ref: string;
  vehicle_ref: string;
  inspection_ref: string;
  booking_status: string;
  resulting_vehicle_status: string;
  activated: boolean;
  attention_reasons: string[];
}

export interface UserRecord {
  public_ref: string;
  email: string | null;
  display_name: string;
  role: Role;
  active: boolean;
}

export interface PrivacyRetention {
  minimum_booking_retention_days: number;
  audit_retention_days: number;
  customers_total: number;
  customers_anonymized: number;
  customers_eligible: number;
}

export interface CustomerAnonymizeResult {
  public_ref: string;
  anonymized_at: string;
  status: "anonymized" | "already_anonymized";
}

export interface Inspection {
  public_ref: string;
  booking_ref: string;
  type: string;
  fuel_level_percent: number;
  cleanliness_ok: boolean;
  damage_reported: boolean;
  technical_warning: boolean;
  odometer_km: number;
  completed_at: string;
}

export interface MaintenanceRecord {
  public_ref: string;
  occurred_at: string;
  odometer_km: number;
  category: string;
  summary: string;
}

export interface DataQualityIssue {
  public_ref: string;
  rule_type: string;
  entity_type: string;
  entity_ref: string;
  severity: "low" | "medium" | "high";
  status: "open" | "deferred" | "resolved" | "rejected";
  evidence: Record<string, unknown>;
  detected_at: string;
  due_at: string | null;
  assigned_to_ref: string | null;
  assigned_to_name: string | null;
  overdue: boolean;
  resolved_at: string | null;
}

export interface VehicleDetail extends Vehicle {
  bookings: BookingSummary[];
  inspections: Inspection[];
  maintenance: MaintenanceRecord[];
  quality_issues: DataQualityIssue[];
}

export interface DashboardMetrics {
  available: number;
  rented: number;
  cleaning: number;
  maintenance: number;
  blocked: number;
  open_quality_issues: number;
  pending_or_failed_workflows: number;
}

export interface EvidenceSignal {
  code: string;
  params?: Record<string, unknown>;
}

export interface AttentionItem {
  kind: string;
  severity: "low" | "medium" | "high";
  rule_type: string;
  evidence_signals: EvidenceSignal[];
  link_type: "vehicle" | "booking" | "customer";
  link_ref: string;
  issue_ref: string | null;
}

export interface TodayItem {
  kind: "departure" | "return";
  booking_ref: string;
  vehicle_ref: string;
  scheduled_at: string;
}

export interface AutomationRun {
  event_id: string;
  event_type: string;
  aggregate_ref: string;
  status: string;
  attempts: number;
  last_error: string | null;
  last_error_code: string | null;
  /** True for the failure the demo seed plants on purpose (see the backend's
   *  DEMO_SCENARIO_ERROR_CODE). Drives the "prepared scenario" labelling instead of
   *  showing it as an unexplained production error. */
  is_demo_scenario: boolean;
  occurred_at: string;
}

export interface Dashboard {
  metrics: DashboardMetrics;
  attention_items: AttentionItem[];
  today: TodayItem[];
  recent_automation: AutomationRun[];
}

export interface RegisterReturnRequest {
  end_odometer_km: number;
  fuel_level_percent: number;
  cleanliness_ok: boolean;
  damage_reported: boolean;
  technical_warning: boolean;
  notes?: string;
}

export interface NextBookingRisk {
  booking_ref: string;
  starts_at: string;
  at_risk: boolean;
}

export interface RegisterReturnResult {
  booking_ref: string;
  vehicle_ref: string;
  inspection_ref: string;
  resulting_vehicle_status: string;
  odometer_regression: boolean;
  quality_issue_ref: string | null;
  workflow_event_id: string;
  correlation_id: string;
  next_booking_risk: NextBookingRisk | null;
}

export interface ReturnPreviewResult {
  booking_ref: string;
  vehicle_ref: string;
  canonical_odometer_km: number;
  submitted_odometer_km: number;
  odometer_regression: boolean;
  resulting_odometer_km: number;
  resulting_vehicle_status: string;
  status_reason: string;
  status_reason_code: string;
  status_reason_params: Record<string, string | number>;
  would_create_quality_issue: boolean;
  attention_reasons: string[];
  next_booking_risk: NextBookingRisk | null;
}

export interface EntitySnapshot {
  entity_type: "customer" | "vehicle" | "booking" | "inspection" | "maintenance";
  public_ref: string;
  [key: string]: unknown;
}

export interface DataQualityIssueDetail extends DataQualityIssue {
  entity_snapshot: EntitySnapshot | null;
  related_snapshots: EntitySnapshot[];
}

export interface ApplyRecommendedStatusResult {
  issue: DataQualityIssue;
  applied_status: string;
  reason_code: string;
}

export interface VehicleStatusFacts {
  active_booking_refs: string[];
  overlapping_booking_pairs: string[][];
  service_threshold_reached: boolean;
  odometer_km: number;
  next_service_km: number;
  open_booking_overlap_issue_ref: string | null;
}

export interface StatusRecommendation {
  current_status: string;
  recommended_status: string | null;
  recommendation_code: string;
  safe_to_apply: boolean;
  manual_review_required: boolean;
  facts: VehicleStatusFacts;
  blocking_reasons: string[];
  recommendation_token: string;
}

export interface ScanResult {
  created: Record<string, number>;
}

export interface SearchResultItem {
  type: "vehicle" | "booking" | "data_quality_issue" | "section";
  label: string;
  detail_code: string;
  detail_params: Record<string, string>;
  link: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
}

export interface MergeCustomersRequest {
  survivor_ref: string;
  field_overrides?: Record<string, string>;
}

export interface MergeCustomersResult {
  issue_ref: string;
  survivor_ref: string;
  loser_ref: string;
  rewired_bookings: number;
}

export interface SourceCard {
  document_id: string;
  title: string;
  version: string;
  section: string;
  excerpt: string;
}

export interface GroundedAnswer {
  answer: string;
  evidence_state: "grounded" | "insufficient" | "unavailable";
  sources: SourceCard[];
  provider: string;
  correlation_id: string;
}

export interface KnowledgeHealth {
  provider: string;
  available: boolean;
  detail: string;
  tenant: string;
  workspace: string;
  collection: string;
  document_count: number | null;
  source_document_count: number;
  reported_synced_document_count: number | null;
  reported_failed_document_count: number | null;
  reported_failures_by_status?: Record<string, number> | null;
  last_sync_at: string | null;
  statistics_state: "verified" | "sync_reported" | "not_reported";
}

export interface N8nWorkflowEvidence {
  name: string;
  built: boolean;
  last_seen_at: string | null;
  state: "no_evidence" | "healthy" | "stale" | "failed";
  last_status: "succeeded" | "failed" | null;
  last_execution_id: string | null;
}

export interface N8nErrorHandlerStatus {
  total_failures_registered: number;
  latest_failure_at: string | null;
  latest_failure_workflow: string | null;
}

export interface N8nIntegrationStatus {
  configured: boolean;
  dispatch_enabled: boolean;
  state: "disabled" | "unavailable" | "degraded" | "operational" | "no_evidence";
  pending: number;
  delivering: number;
  /** Every failed delivery, prepared and real together. */
  failed: number;
  /** Failures that were not planted by the demo seed -- the only ones that affect state. */
  unexpected_failed: number;
  /** Prepared demo failures. Visible and counted, but never a health signal. */
  demo_scenario_failed: number;
  succeeded: number;
  latest_success_at: string | null;
  /** Most recent real failure; a prepared one never sets this. */
  latest_failure_at: string | null;
  latest_demo_scenario_at: string | null;
  expected_workflow_count: number;
  known_workflow_count: number;
  workflows: N8nWorkflowEvidence[];
  error_handler: N8nErrorHandlerStatus;
}

export interface McpHubIntegrationStatus {
  registration_enabled: boolean;
  state: "not_configured" | "no_evidence" | "operational";
  total_calls: number;
  last_tool: string | null;
  last_client: string | null;
  last_called_at: string | null;
  hub_reachable: boolean | null;
}

export interface IntegrationStatus {
  n8n: N8nIntegrationStatus;
  mcp_hub: McpHubIntegrationStatus;
}

export interface DemoScenario {
  id: string;
  estimated_minutes: number;
  required_roles: Role[];
  start_path: string;
  ready: boolean;
  blocked_reason_code: string | null;
  blocked_reason_params: Record<string, string>;
}

export interface DemoIntegrationSummary {
  key: "n8n" | "ragcore" | "mcp_hub";
  status_code: string;
  detail_code: string;
  detail_params: Record<string, string | number>;
}

export interface DemoManifest {
  demo_mode: boolean;
  organization_name: string;
  timezone: string;
  synthetic_data: boolean;
  allow_reset: boolean;
  last_reset_at: string | null;
  anchor_date: string | null;
  guide_available: boolean;
  required_roles: Role[];
  scenarios: DemoScenario[];
  integrations: DemoIntegrationSummary[];
}

export interface AuditEvent {
  id: string;
  actor_type: string;
  actor_label: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_ref: string | null;
  entity_link: string | null;
  correlation_id: string;
  occurred_at: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
}
