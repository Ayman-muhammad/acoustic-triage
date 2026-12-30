/*
 * TypeScript mirror of the FastAPI Pydantic schemas. Keep this file in sync
 * with backend/app/schemas. Any drift will be caught by manual QA, but the
 * right long-term answer is OpenAPI codegen (Batch 10 backlog).
 */

export type Role = "admin" | "nurse" | "viewer";

export type ScoreSemantic =
  | "anomaly_score"
  | "model_confidence"
  | "calibrated_probability"
  | "clinical_risk";

export type QualityState = "unknown" | "good" | "degraded" | "invalid";

export type TriageStatus =
  | "pending"
  | "in_review"
  | "reviewed"
  | "escalated"
  | "dismissed";

export interface ApiError {
  code: string;
  message: string;
  request_id: string;
  details?: unknown;
}

export interface PageMeta {
  offset: number;
  limit: number;
  total: number;
}

export interface CursorMeta {
  next_cursor: string | null;
  limit: number;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

export interface CursorPage<T> {
  items: T[];
  meta: CursorMeta;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}


export interface UserUpdate {
  role?: Role;
  is_active?: boolean;
  full_name?: string;
}

export interface Device {
  id: string;
  device_id: string;
  name: string;
  firmware_version: string | null;
  last_seen_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Observation {
  id: string;
  device_pk: string;
  device_observation_id: string;
  observed_at: string;
  ingested_at: string;
  quality_state: QualityState;
  feature_vector: Record<string, unknown> | null;
  model_id: string | null;
  model_version: string | null;
  score: number | null;
  score_semantic: ScoreSemantic | null;
  score_details: Record<string, unknown> | null;
}

export interface InferenceResult {
  id: string;
  observation_id: string;
  model_id: string;
  model_version: string;
  output: Record<string, unknown>;
  produced_at: string;
}

export interface ObservationDetail extends Observation {
  inference: InferenceResult | null;
  triage_status: TriageStatus | null;
}

export interface TriageRecord {
  id: string;
  observation_id: string;
  reviewer_id: string | null;
  status: TriageStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface AuditEvent {
  id: string;
  actor_id: string | null;
  actor_device_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  outcome: "success" | "failure" | "denied";
  request_id: string | null;
  metadata_json: Record<string, unknown> | null;
  created_at: string;
}