CREATE TABLE account_flags (
  owner_id text NOT NULL,
  flag text NOT NULL CHECK (flag IN ('auto_whatsapp', 'pulso_bridge')),
  enabled boolean NOT NULL DEFAULT false,
  PRIMARY KEY (owner_id, flag)
);
INSERT INTO account_flags (owner_id, flag, enabled) VALUES ('owner', 'auto_whatsapp', true), ('owner', 'pulso_bridge', true);
