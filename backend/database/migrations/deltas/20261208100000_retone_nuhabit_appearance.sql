-- Website 2026 palette for saved company themes. A company that saved the
-- NüHabit preset stored its colors in configuration.company_appearance.theme,
-- and those colors override the CSS defaults, so the dashboard would stay
-- green. This swaps only the old preset colors for their new values (lime to
-- orange, forest and ink to night) in themes still on the nuhabit preset;
-- colors a company picked by hand stay. Idempotent: a second run finds none.

UPDATE configuration.company_appearance
SET theme = regexp_replace(regexp_replace(regexp_replace(regexp_replace(
      regexp_replace(regexp_replace(regexp_replace(regexp_replace(theme::text,
      '#daff59', '#e08605', 'gi'),
      '#00281a', '#131313', 'gi'),
      '#131a1c', '#131313', 'gi'),
      '#203b32', '#232323', 'gi'),
      '#fdfff2', '#fffdf8', 'gi'),
      '#f3ece2', '#f5f2e8', 'gi'),
      '#eeffb1', '#fcebd2', 'gi'),
      '#abde67', '#f09a1c', 'gi')::jsonb,
    updated_at = now()
WHERE theme->>'presetId' = 'nuhabit'
  AND theme::text ~* '#(daff59|00281a|131a1c|203b32|fdfff2|f3ece2|eeffb1|abde67)';
