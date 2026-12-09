-- Migration 0013: Premium SaaS capabilities
-- Adds workspace billing + overage buffering, field-level envelope encryption keys,
-- synthetic form uptime checks, B2B lead enrichments, and per-form compliance flags.

ALTER TABLE forms ADD COLUMN zero_pii_email INTEGER NOT NULL DEFAULT 0;
ALTER TABLE forms ADD COLUMN encrypted_fields_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE forms ADD COLUMN synthetic_check_interval_min INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS workspace_billing (
  workspace_id TEXT PRIMARY KEY,
  plan TEXT NOT NULL DEFAULT 'trial',
  status TEXT NOT NULL DEFAULT 'trialing',
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  current_period_end INTEGER,
  monthly_submission_limit INTEGER NOT NULL DEFAULT 500,
  monthly_enrichment_limit INTEGER NOT NULL DEFAULT 100,
  seat_limit INTEGER NOT NULL DEFAULT 3,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS workspace_keys (
  workspace_id TEXT PRIMARY KEY,
  wrapped_dek TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  rotated_at INTEGER
);

CREATE TABLE IF NOT EXISTS synthetic_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id TEXT NOT NULL,
  status TEXT NOT NULL,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  detail TEXT NOT NULL DEFAULT '',
  checked_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_synthetic_checks_form ON synthetic_checks (form_id, checked_at DESC);

CREATE TABLE IF NOT EXISTS lead_enrichments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL,
  contact_id TEXT,
  domain TEXT NOT NULL DEFAULT '',
  company_json TEXT NOT NULL DEFAULT '{}',
  ai_score INTEGER NOT NULL DEFAULT 0,
  ai_intent TEXT NOT NULL DEFAULT 'other',
  ai_summary TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lead_enrichments_sub ON lead_enrichments (submission_id);
CREATE INDEX IF NOT EXISTS idx_lead_enrichments_contact ON lead_enrichments (contact_id);
