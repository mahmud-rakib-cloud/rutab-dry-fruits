-- Row Level Security + explicit column grants.
-- Philosophy: browser roles get the minimum. Every write that affects money, roles, access or
-- content goes through server code using the service role after server-side authorization.

alter table public.profiles        enable row level security;
alter table public.courses         enable row level security;
alter table public.lessons         enable row level security;
alter table public.orders          enable row level security;
alter table public.payments        enable row level security;
alter table public.enrollments     enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.notifications   enable row level security;
alter table public.admin_logs      enable row level security;
alter table public.support_tickets enable row level security;

-- Start from zero, then grant explicitly.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

-- profiles
grant select on public.profiles to authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;
create policy profiles_select_own   on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update_own   on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- courses: published are public
grant select on public.courses to anon, authenticated;
create policy courses_select on public.courses for select to anon, authenticated
  using (status = 'published' or public.is_admin());

-- lessons: curriculum metadata only. video_id and notes_path are NOT granted.
grant select (id, course_id, title, description, position, duration_seconds, is_demo, is_published, created_at, updated_at)
  on public.lessons to anon, authenticated;
create policy lessons_select on public.lessons for select to anon, authenticated
  using (
    public.is_admin()
    or (is_published and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'))
  );

-- orders / payments / enrollments: students read their own, never write.
grant select on public.orders to authenticated;
create policy orders_select_own on public.orders for select to authenticated using (user_id = auth.uid() or public.is_admin());

grant select (id, order_id, provider, tran_id, amount_paisa, status, verified_at, created_at) on public.payments to authenticated;
create policy payments_select_own on public.payments for select to authenticated
  using (public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

grant select on public.enrollments to authenticated;
create policy enrollments_select_own on public.enrollments for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- lesson_progress: own rows, only for lessons the user can actually access
grant select on public.lesson_progress to authenticated;
grant insert (user_id, lesson_id, completed, completed_at, last_position_seconds) on public.lesson_progress to authenticated;
grant update (completed, completed_at, last_position_seconds) on public.lesson_progress to authenticated;
create policy progress_select_own on public.lesson_progress for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy progress_insert_own on public.lesson_progress for insert to authenticated
  with check (user_id = auth.uid() and public.current_user_can_access_lesson(lesson_id));
create policy progress_update_own on public.lesson_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.current_user_can_access_lesson(lesson_id));

-- notifications: read own, mark as read only
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy notifications_select_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update_own on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- support tickets: create and read own; replies/status are admin (service role) only
grant select on public.support_tickets to authenticated;
grant insert (user_id, subject, message) on public.support_tickets to authenticated;
create policy tickets_select_own on public.support_tickets for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy tickets_insert_own on public.support_tickets for insert to authenticated
  with check (user_id = auth.uid() and status = 'open' and admin_reply is null);

-- admin_logs: admin read-only from the browser role; writes via service role
grant select on public.admin_logs to authenticated;
create policy admin_logs_select on public.admin_logs for select to authenticated using (public.is_admin());
