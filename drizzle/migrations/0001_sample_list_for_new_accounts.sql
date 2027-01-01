create or replace function public.add_sample_list()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_list_id uuid;
begin
  begin
    insert into public.lists (user_id, name)
    values (new.id, 'Getting started')
    returning id into new_list_id;

    -- Spaced creation times keep the tasks in this order.
    insert into public.tasks (list_id, user_id, title, is_completed, created_at)
    values
      (new_list_id, new.id, 'Create your account', true, now()),
      (new_list_id, new.id, 'Tick this task to mark it done', false, now() + interval '1 millisecond'),
      (new_list_id, new.id, 'Add a task of your own', false, now() + interval '2 milliseconds'),
      (new_list_id, new.id, 'Create a new list from the dashboard', false, now() + interval '3 milliseconds');
  exception when others then
    -- Sample data must never block sign-up.
    raise warning 'Sample list was not created: %', sqlerrm;
  end;
  return new;
end;
$$;

revoke execute on function public.add_sample_list() from public, anon, authenticated;

create trigger on_auth_user_created_sample_list
  after insert on auth.users
  for each row execute function public.add_sample_list();
