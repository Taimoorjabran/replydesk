-- Demo data for local development (`supabase db reset`).
insert into public.workspaces (id, name, slug)
values ('00000000-0000-0000-0000-000000000001', 'Demo Coffee Co.', 'demo-coffee');

insert into public.contacts (workspace_id, name, email, tags) values
  ('00000000-0000-0000-0000-000000000001', 'Aisha Khan',  'aisha@example.com',  '{vip,newsletter}'),
  ('00000000-0000-0000-0000-000000000001', 'Rahul Mehta', 'rahul@example.com',  '{newsletter}'),
  ('00000000-0000-0000-0000-000000000001', 'Sara Levi',   'sara@example.com',   '{}');
