-- Debrief database schema. Run once in the Supabase SQL editor.
-- Every table is private to its owner (row level security); a shared
-- evaluation is readable only through get_shared_evaluation(token).

create extension if not exists pgcrypto;

create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  structure jsonb not null,          -- { scale, sections: [{ title, fields: [...] }] }
  source text not null default 'upload', -- 'upload' | 'job_description'
  confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists roles (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  jd_text text not null default '',
  template_id uuid references templates on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists evaluations (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  role_id uuid not null references roles on delete cascade,
  candidate_label text not null,
  transcript text not null,
  template_snapshot jsonb not null,  -- the template as it was when filled
  result jsonb not null,             -- { fields: [...], summary, recommendation }
  share_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists roles_owner_idx on roles (owner);
create index if not exists templates_owner_idx on templates (owner);
create index if not exists evaluations_role_idx on evaluations (role_id);

-- Newer Supabase projects don't grant table access to signed-in users by default.
-- Row level security below still limits each user to their own rows.
grant select, insert, update, delete on templates, roles, evaluations to authenticated;

alter table templates enable row level security;
alter table roles enable row level security;
alter table evaluations enable row level security;

drop policy if exists "own templates" on templates;
create policy "own templates" on templates
  for all using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "own roles" on roles;
create policy "own roles" on roles
  for all using (owner = auth.uid()) with check (owner = auth.uid());

drop policy if exists "own evaluations" on evaluations;
create policy "own evaluations" on evaluations
  for all using (owner = auth.uid()) with check (owner = auth.uid());

-- Read-only access to one evaluation by its share token, no login needed.
create or replace function get_shared_evaluation(token text)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'candidate_label', e.candidate_label,
    'role_title', r.title,
    'template', e.template_snapshot,
    'result', e.result,
    'created_at', e.created_at
  )
  from evaluations e
  join roles r on r.id = e.role_id
  where e.share_token is not null
    and length(token) >= 20
    and e.share_token = token
  limit 1;
$$;

revoke all on function get_shared_evaluation(text) from public;
grant execute on function get_shared_evaluation(text) to anon, authenticated;
