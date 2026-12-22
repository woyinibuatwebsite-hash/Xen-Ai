-- Append-only service journal. No prompts, user email addresses or provider error bodies.
create table public.xen_activity_v5 (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('answer', 'failure', 'admin')),
  provider text check (provider in ('groq', 'tokenmurah')),
  actor_id uuid,
  target_id uuid,
  action text check (action in ('ban', 'unban', 'promote', 'revoke', 'rename')),
  check (case when kind = 'admin' then actor_id is not null and target_id is not null and action is not null
              else actor_id is null and target_id is null and action is null end)
);
create index xen_activity_v5_recent on public.xen_activity_v5 (created_at desc);
create index xen_activity_v5_admin on public.xen_activity_v5 (created_at desc) where kind = 'admin';
alter table public.xen_activity_v5 enable row level security;
revoke all on table public.xen_activity_v5 from public, anon, authenticated, service_role;
grant select, insert on table public.xen_activity_v5 to service_role;
revoke all on sequence public.xen_activity_v5_id_seq from public, anon, authenticated;
grant usage on sequence public.xen_activity_v5_id_seq to service_role;

create function public.xen_usage_v5()
returns table(day date, answers bigint, failures bigint, backup bigint)
language sql stable security invoker set search_path = '' as $$
  select (a.created_at at time zone 'Asia/Jakarta')::date,
         count(*) filter (where a.kind='answer'),
         count(*) filter (where a.kind='failure'),
         count(*) filter (where a.kind='answer' and a.provider='tokenmurah')
    from public.xen_activity_v5 a
   where a.created_at >= (((now() at time zone 'Asia/Jakarta')::date - 6)::timestamp at time zone 'Asia/Jakarta')
     and a.kind in ('answer','failure')
   group by 1 order by 1;
$$;
revoke all on function public.xen_usage_v5() from public, anon, authenticated;
grant execute on function public.xen_usage_v5() to service_role;
