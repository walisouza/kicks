ALTER TABLE whatsapp_schedule ADD COLUMN IF NOT EXISTS automatic BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS whatsapp_schedule_automatic_slot
  ON whatsapp_schedule (owner_id, scheduled_at) WHERE automatic;

CREATE TABLE IF NOT EXISTS whatsapp_automation (
  owner_id TEXT PRIMARY KEY,
  started_at TIMESTAMPTZ NOT NULL
);
