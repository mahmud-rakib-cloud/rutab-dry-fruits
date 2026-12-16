-- Helpers, integrity triggers and the central access-check function.

create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated    before update on public.profiles        for each row execute function public.set_updated_at();
create trigger courses_updated     before update on public.courses         for each row execute function public.set_updated_at();
create trigger lessons_updated     before update on public.lessons         for each row execute function public.set_updated_at();
create trigger orders_updated      before update on public.orders          for each row execute function public.set_updated_at();
create trigger payments_updated    before update on public.payments        for each row execute function public.set_updated_at();
create trigger enrollments_updated before update on public.enrollments     for each row execute function public.set_updated_at();
create trigger progress_updated    before update on public.lesson_progress for each row execute function public.set_updated_at();
create trigger tickets_updated     before update on public.support_tickets for each row execute function public.set_updated_at();

-- New auth user -> profile. The role is ALWAYS 'student'; user metadata is never trusted for it.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Browser roles can never change a profile's role (defence in depth on top of column grants).
create function public.guard_profile_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_user in ('anon', 'authenticated') then
    raise exception 'role cannot be changed from the client' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- At most 5 free demo lessons platform-wide.
create function public.enforce_demo_limit() returns trigger language plpgsql as $$
begin
  if new.is_demo then
    perform pg_advisory_xact_lock(hashtext('mission_dhabi_demo_limit'));
    if (select count(*) from public.lessons where is_demo and id <> new.id) >= 5 then
      raise exception 'at most 5 demo lessons are allowed' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger lessons_demo_limit before insert or update of is_demo on public.lessons
  for each row execute function public.enforce_demo_limit();

-- Audit log is append-only.
create function public.admin_logs_immutable() returns trigger language plpgsql as $$
begin raise exception 'admin_logs is append-only' using errcode = '42501'; end $$;
create trigger admin_logs_no_update before update or delete on public.admin_logs
  for each row execute function public.admin_logs_immutable();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- THE access rule (spec section 10). Demo lessons are public; paid lessons need an Active,
-- in-period enrollment for the lesson's own course; lesson and course must be published.
create function public.can_access_lesson(p_user uuid, p_lesson uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.lessons l
    join public.courses c on c.id = l.course_id
    where l.id = p_lesson
      and l.is_published
      and c.status = 'published'
      and (
        l.is_demo
        or (
          p_user is not null
          and exists (
            select 1 from public.enrollments e
            where e.user_id = p_user
              and e.course_id = l.course_id
              and e.status = 'active'
              and e.starts_at <= now()
              and (e.expires_at is null or e.expires_at > now())
          )
        )
      )
  );
$$;

-- Wrapper bound to the caller's own session (for RLS policies).
create function public.current_user_can_access_lesson(p_lesson uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_access_lesson(auth.uid(), p_lesson);
$$;

-- Marks overdue active enrollments as expired (call from a scheduled job).
create function public.expire_enrollments() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.enrollments set status = 'expired'
  where status = 'active' and expires_at is not null and expires_at <= now();
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.can_access_lesson(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.expire_enrollments() from public, anon, authenticated;
grant  execute on function public.can_access_lesson(uuid, uuid) to service_role;
grant  execute on function public.expire_enrollments() to service_role;
grant  execute on function public.is_admin() to anon, authenticated;
grant  execute on function public.current_user_can_access_lesson(uuid) to anon, authenticated;
