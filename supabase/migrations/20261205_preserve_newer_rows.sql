-- Existing installations can run this migration in the SQL editor.
create or replace function public.preserve_newer_fitness_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists preserve_newer_fitness_row on public.workouts;
create trigger preserve_newer_fitness_row before update on public.workouts
for each row execute function public.preserve_newer_fitness_row();
drop trigger if exists preserve_newer_fitness_row on public.body_metrics;
create trigger preserve_newer_fitness_row before update on public.body_metrics
for each row execute function public.preserve_newer_fitness_row();
drop trigger if exists preserve_newer_fitness_row on public.program_overrides;
create trigger preserve_newer_fitness_row before update on public.program_overrides
for each row execute function public.preserve_newer_fitness_row();
