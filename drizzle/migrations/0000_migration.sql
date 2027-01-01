-- TaskFlow: lists and tasks, owner-only access

create table public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  list_id      uuid not null references public.lists (id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 500),
  is_completed boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index lists_user_id_updated_at_idx on public.lists (user_id, updated_at desc);
create index tasks_list_id_idx on public.tasks (list_id, is_completed, created_at);
create index tasks_user_id_idx on public.tasks (user_id);

revoke all on public.lists from anon;
revoke all on public.tasks from anon;
grant select, insert, update, delete on public.lists to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant all on public.lists to service_role;
grant all on public.tasks to service_role;

alter table public.lists enable row level security;
alter table public.tasks enable row level security;
alter table public.lists force row level security;
alter table public.tasks force row level security;

create policy "lists_select_own" on public.lists
  for select to authenticated using (user_id = (select auth.uid()));
create policy "lists_insert_own" on public.lists
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lists_update_own" on public.lists
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "lists_delete_own" on public.lists
  for delete to authenticated using (user_id = (select auth.uid()));

-- Tasks require ownership of both the task and its parent list
create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.lists l where l.id = tasks.list_id and l.user_id = (select auth.uid())));
create policy "tasks_insert_own_list" on public.tasks
  for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.lists l where l.id = tasks.list_id and l.user_id = (select auth.uid())));
create policy "tasks_update_own_list" on public.tasks
  for update to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.lists l where l.id = tasks.list_id and l.user_id = (select auth.uid())))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.lists l where l.id = tasks.list_id and l.user_id = (select auth.uid())));
create policy "tasks_delete_own_list" on public.tasks
  for delete to authenticated
  using (user_id = (select auth.uid()) and exists (
    select 1 from public.lists l where l.id = tasks.list_id and l.user_id = (select auth.uid())));

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger lists_set_updated_at before update on public.lists
  for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- A task always takes the user_id of its parent list
create or replace function public.enforce_task_owner()
returns trigger language plpgsql set search_path = '' as $$
declare
  parent_owner uuid;
begin
  select l.user_id into parent_owner from public.lists l where l.id = new.list_id;
  if parent_owner is null then
    raise exception 'List not found or not accessible' using errcode = '42501';
  end if;
  new.user_id := parent_owner;
  return new;
end;
$$;

create trigger tasks_enforce_owner before insert or update of list_id, user_id on public.tasks
  for each row execute function public.enforce_task_owner();

-- Bump the parent list's updated_at when its tasks change
create or replace function public.touch_parent_list()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    update public.lists set updated_at = now() where id = old.list_id;
    return old;
  end if;
  update public.lists set updated_at = now() where id = new.list_id;
  return new;
end;
$$;

revoke execute on function public.touch_parent_list() from public, anon, authenticated;

create trigger tasks_touch_list after insert or update or delete on public.tasks
  for each row execute function public.touch_parent_list();
