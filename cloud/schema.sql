-- Dispatch Pilot private workspace. Run in a dedicated Supabase project.
-- No operational data or credentials belong in this repository.
create table public.dispatch_members (
 workspace_id uuid not null,
 user_id uuid not null references auth.users(id),
 primary key(workspace_id,user_id)
);
create table public.dispatch_snapshots (
 workspace_id uuid primary key,
 revision bigint not null default 0,
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id)
);
alter table public.dispatch_members enable row level security;
alter table public.dispatch_snapshots enable row level security;
revoke all on public.dispatch_members,public.dispatch_snapshots from anon,authenticated;
grant select on public.dispatch_members,public.dispatch_snapshots to authenticated;
create policy own_membership on public.dispatch_members for select to authenticated using(user_id=auth.uid());
create policy workspace_read on public.dispatch_snapshots for select to authenticated using(exists(select 1 from public.dispatch_members m where m.workspace_id=dispatch_snapshots.workspace_id and m.user_id=auth.uid()));
create or replace function public.dispatch_commit(p_workspace uuid,p_expected bigint,p_payload jsonb)
returns bigint language plpgsql security definer set search_path='' as $$
declare next_revision bigint;
begin
 if auth.uid() is null or not exists(select 1 from public.dispatch_members where workspace_id=p_workspace and user_id=auth.uid()) then
 raise exception 'Access denied' using errcode='42501';
 end if;
 if p_payload is null or jsonb_typeof(p_payload)<>'object' or not (p_payload ? 'trucks' and p_payload ? 'customers' and p_payload ? 'orders') then
 raise exception 'Invalid snapshot';
 end if;
 update public.dispatch_snapshots set payload=p_payload,revision=revision+1,updated_at=now(),updated_by=auth.uid()
 where workspace_id=p_workspace and revision=p_expected returning revision into next_revision;
 if not found then raise exception 'Revision conflict' using errcode='40001'; end if;
 return next_revision;
end $$;
revoke all on function public.dispatch_commit(uuid,bigint,jsonb) from public,anon;
grant execute on function public.dispatch_commit(uuid,bigint,jsonb) to authenticated;
-- Bootstrap membership and initial revision 0 snapshot through trusted admin SQL,
-- only after verifying both user IDs and importing the authoritative backup privately.
