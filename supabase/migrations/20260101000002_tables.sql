-- Mission ঢাবি: core tables. All money is integer paisa (1 BDT = 100 paisa).

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  phone       text check (phone is null or phone ~ '^\+?[0-9]{10,15}$'),
  avatar_url  text,
  role        public.user_role not null default 'student',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- Version 1 has exactly one Main Admin.
create unique index profiles_single_admin on public.profiles (role) where role = 'admin';

create table public.courses (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title                text not null check (char_length(title) between 3 and 200),
  description          text not null default '',
  thumbnail_url        text,
  price_paisa          integer not null check (price_paisa >= 0),
  discount_price_paisa integer check (discount_price_paisa is null or discount_price_paisa >= 0),
  duration_label       text,                                   -- e.g. "৬ মাস"
  access_days          integer check (access_days is null or access_days > 0), -- default access period after approval
  status               public.course_status not null default 'draft',
  published_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint discount_not_above_price check (discount_price_paisa is null or discount_price_paisa <= price_paisa)
);
create index courses_status_idx on public.courses (status);

create table public.lessons (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 200),
  description      text not null default '',
  position         integer not null check (position >= 1),
  video_id         text,            -- private video-host id. SERVER ONLY, never granted to browser roles.
  notes_path       text,            -- private storage path of PDF notes. SERVER ONLY.
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  is_demo          boolean not null default false,
  is_published     boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint lessons_course_position_uniq unique (course_id, position) deferrable initially deferred
);
create index lessons_course_idx on public.lessons (course_id);
create index lessons_demo_idx on public.lessons (is_demo) where is_demo;

create table public.orders (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete restrict,
  course_id    uuid not null references public.courses (id) on delete restrict,
  amount_paisa integer not null check (amount_paisa >= 0),  -- snapshot computed server-side from course prices
  currency     text not null default 'BDT' check (currency = 'BDT'),
  status       public.order_status not null default 'pending',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id);
create index orders_course_idx on public.orders (course_id);
create unique index orders_one_pending_per_course on public.orders (user_id, course_id) where status = 'pending';

create table public.payments (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders (id) on delete restrict,
  provider        text not null,                       -- 'sslcommerz', 'sandbox', ...
  tran_id         text not null,                       -- our transaction id sent to the gateway
  gateway_ref     text,                                -- gateway validation id / bank transaction id
  amount_paisa    integer not null check (amount_paisa >= 0),
  status          public.payment_status not null default 'initiated',
  raw_response    jsonb,                               -- SERVER ONLY
  verified_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint payments_provider_tran_uniq unique (provider, tran_id),
  constraint succeeded_requires_verification check (status <> 'succeeded' or verified_at is not null)
);
create unique index payments_provider_ref_uniq on public.payments (provider, gateway_ref) where gateway_ref is not null;
create index payments_order_idx on public.payments (order_id);

create table public.enrollments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  course_id   uuid not null references public.courses (id) on delete cascade,
  order_id    uuid references public.orders (id) on delete set null,
  status      public.enrollment_status not null default 'pending',
  starts_at   timestamptz,
  expires_at  timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- one enrollment record per student-course pair: no duplicate/overlapping enrollments possible
  constraint enrollments_user_course_uniq unique (user_id, course_id),
  constraint active_requires_start check (status <> 'active' or starts_at is not null),
  constraint expiry_after_start check (expires_at is null or starts_at is null or expires_at > starts_at)
);
create index enrollments_course_idx on public.enrollments (course_id);
create index enrollments_status_idx on public.enrollments (status);

create table public.lesson_progress (
  user_id               uuid not null references public.profiles (id) on delete cascade,
  lesson_id             uuid not null references public.lessons (id) on delete cascade,
  completed             boolean not null default false,
  completed_at          timestamptz,
  last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  updated_at            timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       public.notification_type not null,
  title      text not null,
  body       text not null default '',
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.admin_logs (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index admin_logs_entity_idx on public.admin_logs (entity_type, entity_id);
create index admin_logs_created_idx on public.admin_logs (created_at desc);

create table public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  subject     text not null check (char_length(subject) between 3 and 200),
  message     text not null check (char_length(message) between 3 and 5000),
  status      public.ticket_status not null default 'open',
  admin_reply text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index support_tickets_user_idx on public.support_tickets (user_id);
