CREATE TABLE IF NOT EXISTS whatsapp_schedule (
  publication_id TEXT PRIMARY KEY REFERENCES publications(id),
  owner_id TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL CHECK (status IN ('pending', 'sending', 'sent', 'cancelled', 'failed', 'review'))
);

CREATE INDEX IF NOT EXISTS whatsapp_schedule_due
  ON whatsapp_schedule (owner_id, scheduled_at) WHERE status = 'pending';
