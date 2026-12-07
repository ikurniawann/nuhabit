-- Newsletter sign-up of the home page ("Good habit starts with you") as a
-- CRM form, like the other site lead forms. The home page sends the email
-- as pic_email and as org_name: the form has no phone, and the CRM merges
-- leads with the same (company, phone, name), so the email keeps each
-- subscriber a lead of its own. Idempotent by slug: staff edits survive a
-- re-run.
INSERT INTO crm.crm_forms (slug, name, title, description, default_source, lead_temperature, submit_label, success_message, fields)
VALUES
  ('newsletter', 'Newsletter', 'Newsletter NUHABIT',
   'Pendaftaran newsletter dari beranda situs.',
   'website', 'dingin', 'Subscribe now', 'Thanks. You''re on the list.',
   '[
     {"key":"pic_email","label":"Email","type":"email","required":true,"placeholder":"Your email here","help_text":null,"options":[],"width":2},
     {"key":"org_name","label":"Nama (diisi otomatis dengan email)","type":"text","required":false,"placeholder":null,"help_text":null,"options":[],"width":2}
   ]'::jsonb)
ON CONFLICT (slug) DO NOTHING;
