-- Auto-Turkey shared facts (spec 003). Idempotent: safe to re-run.

create table if not exists public.autoturkey_settings (
  key        text primary key,
  value      text not null,
  updated_by text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.autoturkey_task_state (
  task_key       text primary key,
  started_at     timestamptz,
  started_by     text,
  done_at        timestamptz,
  done_by        text,
  nudge_acked_at timestamptz,
  updated_at     timestamptz not null default now()
);

create table if not exists public.autoturkey_dishes (
  dish_name  text primary key,
  claimed_by text,
  cook       text,
  updated_by text not null,
  updated_at timestamptz not null default now()
);

-- updated_at is the shared "now" the solver uses, so the server clock sets it.
create or replace function public.autoturkey_touch()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Concurrent Start: the earliest start wins. An acknowledgement alone must not move the plan.
create or replace function public.autoturkey_task_state_merge()
returns trigger language plpgsql as $$
begin
  if old.started_at is not null and new.started_at is not null and old.started_at < new.started_at then
    new.started_at := old.started_at;
    new.started_by := old.started_by;
  end if;
  if (new.started_at, new.started_by, new.done_at, new.done_by)
     is not distinct from (old.started_at, old.started_by, old.done_at, old.done_by) then
    new.updated_at := old.updated_at;
  else
    new.updated_at := now();
  end if;
  return new;
end $$;

drop trigger if exists autoturkey_settings_touch on public.autoturkey_settings;
create trigger autoturkey_settings_touch before insert or update on public.autoturkey_settings
  for each row execute function public.autoturkey_touch();

drop trigger if exists autoturkey_dishes_touch on public.autoturkey_dishes;
create trigger autoturkey_dishes_touch before insert or update on public.autoturkey_dishes
  for each row execute function public.autoturkey_touch();

drop trigger if exists autoturkey_task_state_touch on public.autoturkey_task_state;
create trigger autoturkey_task_state_touch before insert on public.autoturkey_task_state
  for each row execute function public.autoturkey_touch();

drop trigger if exists autoturkey_task_state_merge on public.autoturkey_task_state;
create trigger autoturkey_task_state_merge before update on public.autoturkey_task_state
  for each row execute function public.autoturkey_task_state_merge();

do $$
declare t text;
begin
  foreach t in array array['autoturkey_settings', 'autoturkey_task_state', 'autoturkey_dishes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists anon_all on public.%I', t);
    execute format('create policy anon_all on public.%I for all to anon using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on public.%I to anon', t);
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
