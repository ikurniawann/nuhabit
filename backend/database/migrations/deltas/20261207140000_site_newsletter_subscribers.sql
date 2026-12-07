-- Newsletter of the public site ("Good Habit Starts With You" in the
-- footer): its own subscriber list instead of CRM leads, and the
-- Situs → Newsletter menu. Email is stored trimmed and lower-cased, one row
-- per address; unsubscribing keeps the row (status, time) so a later
-- sign-up is a resubscribe. Idempotent.

CREATE TABLE IF NOT EXISTS site.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (email = lower(btrim(email)) AND email <> ''),
  status text NOT NULL DEFAULT 'subscribed' CHECK (status IN ('subscribed', 'unsubscribed')),
  source text,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  consent_at timestamptz NOT NULL DEFAULT now(),
  consent_ip text,
  unsubscribe_token text NOT NULL,
  unsubscribed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_email_key ON site.newsletter_subscribers (email);
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_subscribers_token_key ON site.newsletter_subscribers (unsubscribe_token);
CREATE INDEX IF NOT EXISTS newsletter_subscribers_consent_idx ON site.newsletter_subscribers (consent_at DESC, id);

INSERT INTO iam.menus (code, menu_name, route_path, icon, menu_type, order_number, permission_context)
VALUES ('site.newsletter', 'Newsletter', '/dashboard/site/newsletter', 'paper-airplane', 'sidebar', 40, '{"actions":["read","update","delete"]}'::jsonb)
ON CONFLICT (code) DO UPDATE SET
  menu_name = EXCLUDED.menu_name, route_path = EXCLUDED.route_path,
  icon = EXCLUDED.icon, menu_type = EXCLUDED.menu_type,
  order_number = EXCLUDED.order_number, permission_context = EXCLUDED.permission_context,
  is_active = true, is_visible = true, deleted_at = NULL, updated_at = now();

UPDATE iam.menus SET module = 'site', level = 2 WHERE code = 'site.newsletter';
UPDATE iam.menus child SET parent_id = parent.id
FROM iam.menus parent
WHERE child.code = 'site.newsletter' AND parent.code = 'site';

INSERT INTO iam.role_menu_permissions (role_id, menu_id, granted_actions)
SELECT r.id, m.id, m.permission_context->'actions'
FROM iam.roles r CROSS JOIN iam.menus m
WHERE r.code IN ('super_admin', 'admin', 'marketing')
  AND m.code = 'site.newsletter'
ON CONFLICT (role_id, menu_id) DO UPDATE SET
  is_active = true, granted_actions = EXCLUDED.granted_actions, updated_at = now();
