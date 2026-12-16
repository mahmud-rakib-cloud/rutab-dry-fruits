-- Mission ঢাবি: enum types
create type public.user_role         as enum ('student', 'admin');
create type public.course_status     as enum ('draft', 'published', 'archived');
create type public.order_status      as enum ('pending', 'paid', 'failed', 'cancelled', 'refunded');
create type public.payment_status    as enum ('initiated', 'succeeded', 'failed', 'cancelled', 'refunded');
create type public.enrollment_status as enum ('pending', 'active', 'suspended', 'expired', 'revoked');
create type public.ticket_status     as enum ('open', 'answered', 'closed');
create type public.notification_type as enum (
  'registration', 'payment_success', 'enrollment_pending', 'enrollment_approved',
  'course_unlocked', 'access_suspended', 'course_expiring', 'new_lesson'
);
