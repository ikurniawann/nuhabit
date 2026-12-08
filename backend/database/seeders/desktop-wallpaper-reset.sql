-- =============================================================================
-- Desktop wallpaper reset: every active account that has IAM access (an
-- iam.user_roles row, or configuration.users.role naming an iam.roles code)
-- gets the default NUHABIT wallpaper ("arkiv", /brand/wallpaper.webp) saved in
-- configuration.user_desktop_prefs. The saved row wins over the browser's
-- localStorage copy, so the old green wallpaper stops coming back. Other
-- preferences (widgets, sound, period) stay. Idempotent.
-- Run: npm run db:seed:desktop-wallpaper
-- =============================================================================

WITH iam_users AS (
  SELECT u.id
  FROM configuration.users u
  WHERE u.status = 'active'
    AND (
      EXISTS (SELECT 1 FROM iam.user_roles ur WHERE ur.user_id = u.id)
      OR EXISTS (SELECT 1 FROM iam.roles r WHERE r.code = u.role AND r.deleted_at IS NULL)
    )
)
INSERT INTO configuration.user_desktop_prefs (user_id, prefs, updated_at)
SELECT id, jsonb_build_object('wallpaper', 'arkiv'), now()
FROM iam_users
ON CONFLICT (user_id) DO UPDATE
SET prefs = configuration.user_desktop_prefs.prefs || jsonb_build_object('wallpaper', 'arkiv'),
    updated_at = now()
WHERE configuration.user_desktop_prefs.prefs->>'wallpaper' IS DISTINCT FROM 'arkiv';
