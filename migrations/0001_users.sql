CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND email <> ''),
  name text NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'member')),
  owner_id text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  disabled_at timestamptz
);
ALTER TABLE login_attempts ADD COLUMN subject_hash text;
ALTER TABLE login_attempts ALTER COLUMN workspace_id DROP NOT NULL;
CREATE INDEX login_attempts_subject_idx ON login_attempts (subject_hash, ip_hash, occurred_at);
