-- v2.0 · Aşama 1: Grup sohbetleri (sınıf, mentör, özel) ve son görülme

-- ---------- Son görülme ----------
create table if not exists public.user_presence (
  username     text not null,
  role         text not null check (role in ('student', 'parent', 'teacher')),
  last_seen_at timestamptz not null default now(),
  primary key (username, role)
);
alter table public.user_presence enable row level security;
drop policy if exists presence_select on public.user_presence;
create policy presence_select on public.user_presence for select to authenticated using (
  public.is_super_admin()
  or lower(username) = lower(public.my_username())
  or (public.is_teacher() and exists (select 1 from public.profiles s where s.username = user_presence.username and s.role = 'student'
        and lower(coalesce(s.mentor_username, '')) = lower(public.my_username()))));
revoke insert, update, delete on public.user_presence from anon, authenticated;
grant select on public.user_presence to authenticated;

create or replace function public.touch_presence(p_role text)
returns void language plpgsql security definer set search_path = public as $$
declare v_me text := public.my_username(); v_role text := public.my_role();
begin
  if v_me is null then return; end if;
  if v_role = 'teacher' then p_role := 'teacher';
  elsif p_role not in ('student', 'parent') then p_role := 'student'; end if;
  insert into public.user_presence (username, role, last_seen_at) values (v_me, p_role, now())
  on conflict (username, role) do update set last_seen_at = excluded.last_seen_at
    where public.user_presence.last_seen_at < now() - interval '60 seconds';
end $$;
revoke all on function public.touch_presence(text) from public, anon;
grant execute on function public.touch_presence(text) to authenticated;

-- ---------- Grup sohbetleri ----------
create table if not exists public.chat_groups (
  id               uuid primary key default gen_random_uuid(),
  kind             text not null check (kind in ('class', 'mentor', 'custom')),
  title            text not null check (char_length(title) between 1 and 80),
  branch           text not null default '',
  mentor_username  text not null default '',
  members          text[] not null default '{}',
  teacher_only     boolean not null default false,
  created_by       text not null default public.my_username(),
  created_at       timestamptz not null default now()
);
create unique index if not exists chat_groups_class_uq on public.chat_groups (branch) where kind = 'class';
create unique index if not exists chat_groups_mentor_uq on public.chat_groups (lower(mentor_username)) where kind = 'mentor';
alter table public.chat_groups enable row level security;

create or replace function public.chat_group_access(p_group uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chat_groups g
    left join public.profiles me on me.username = public.my_username()
    where g.id = p_group and (
      public.is_super_admin()
      or (g.kind = 'class' and (
            (public.my_role() = 'student' and coalesce(me.branch, '') = g.branch)
            or exists (select 1 from public.class_teachers c where c.branch = g.branch and lower(c.teacher_username) = lower(public.my_username()))
            or exists (select 1 from public.profiles s where s.role = 'student' and s.branch = g.branch and lower(coalesce(s.mentor_username, '')) = lower(public.my_username()))))
      or (g.kind = 'mentor' and (
            lower(g.mentor_username) = lower(public.my_username())
            or (public.my_role() = 'student' and lower(coalesce(me.mentor_username, '')) = lower(g.mentor_username))))
      or (g.kind = 'custom' and (lower(public.my_username()) = any (select lower(x) from unnest(g.members) x) or lower(g.created_by) = lower(public.my_username())))
    ))
$$;
revoke all on function public.chat_group_access(uuid) from public, anon;
grant execute on function public.chat_group_access(uuid) to authenticated;

drop policy if exists cg_select on public.chat_groups;
create policy cg_select on public.chat_groups for select to authenticated using (public.chat_group_access(id));
drop policy if exists cg_insert on public.chat_groups;
create policy cg_insert on public.chat_groups for insert to authenticated with check (
  public.is_teacher() and lower(created_by) = lower(public.my_username()) and (
    public.is_super_admin()
    or (kind = 'custom')
    or (kind = 'mentor' and lower(mentor_username) = lower(public.my_username()))
    or (kind = 'class' and exists (select 1 from public.class_teachers c where c.branch = chat_groups.branch and lower(c.teacher_username) = lower(public.my_username())))));
drop policy if exists cg_update on public.chat_groups;
create policy cg_update on public.chat_groups for update to authenticated
  using (public.is_super_admin() or lower(created_by) = lower(public.my_username()))
  with check (public.is_super_admin() or lower(created_by) = lower(public.my_username()));
drop policy if exists cg_delete on public.chat_groups;
create policy cg_delete on public.chat_groups for delete to authenticated
  using (public.is_super_admin() or (kind = 'custom' and lower(created_by) = lower(public.my_username())));
grant select, insert, update, delete on public.chat_groups to authenticated;

create table if not exists public.chat_messages (
  id          uuid primary key default gen_random_uuid(),
  group_id    uuid not null references public.chat_groups(id) on delete cascade,
  sender      text not null default public.my_username(),
  sender_role text not null check (sender_role in ('student', 'parent', 'teacher')),
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists chat_messages_group_idx on public.chat_messages (group_id, created_at);
alter table public.chat_messages enable row level security;
drop policy if exists cm_select on public.chat_messages;
create policy cm_select on public.chat_messages for select to authenticated using (public.chat_group_access(group_id));
drop policy if exists cm_insert on public.chat_messages;
create policy cm_insert on public.chat_messages for insert to authenticated with check (
  lower(sender) = lower(public.my_username()) and public.chat_group_access(group_id)
  and ((public.my_role() = 'student' and sender_role in ('student', 'parent')) or (public.is_teacher() and sender_role = 'teacher'))
  and (public.is_teacher() or not exists (select 1 from public.chat_groups g where g.id = group_id and g.teacher_only)));
drop policy if exists cm_delete on public.chat_messages;
create policy cm_delete on public.chat_messages for delete to authenticated
  using (public.is_super_admin() or (lower(sender) = lower(public.my_username()) and created_at > now() - interval '15 minutes'));
grant select, insert, delete on public.chat_messages to authenticated;

create table if not exists public.chat_reads (
  group_id     uuid not null references public.chat_groups(id) on delete cascade,
  username     text not null default public.my_username(),
  role         text not null check (role in ('student', 'parent', 'teacher')),
  last_read_at timestamptz not null default now(),
  primary key (group_id, username, role)
);
alter table public.chat_reads enable row level security;
drop policy if exists cr_all on public.chat_reads;
create policy cr_all on public.chat_reads for all to authenticated
  using (lower(username) = lower(public.my_username()))
  with check (lower(username) = lower(public.my_username()) and public.chat_group_access(group_id));
grant select, insert, update on public.chat_reads to authenticated;

-- Sınıf ve mentör gruplarını kendiliğinden oluştur (yoksa)
create or replace function public.ensure_my_chat_groups()
returns void language plpgsql security definer set search_path = public as $$
declare v_me text := public.my_username(); b text; v_mentor text; v_branch text;
begin
  if v_me is null then return; end if;
  if public.is_teacher() then
    for b in select distinct c.branch from public.class_teachers c where lower(c.teacher_username) = lower(v_me) and c.branch <> '' loop
      insert into public.chat_groups (kind, title, branch, created_by) values ('class', b || ' sınıf grubu', b, v_me) on conflict do nothing;
    end loop;
    if exists (select 1 from public.profiles s where s.role = 'student' and lower(coalesce(s.mentor_username, '')) = lower(v_me)) then
      insert into public.chat_groups (kind, title, mentor_username, created_by)
      values ('mentor', coalesce((select full_name from public.profiles where lower(username) = lower(v_me) limit 1), v_me) || ' mentör grubu', v_me, v_me) on conflict do nothing;
    end if;
  else
    select branch, mentor_username into v_branch, v_mentor from public.profiles where username = v_me;
    if coalesce(v_branch, '') <> '' then
      insert into public.chat_groups (kind, title, branch, created_by) values ('class', v_branch || ' sınıf grubu', v_branch, v_me) on conflict do nothing;
    end if;
    if coalesce(v_mentor, '') <> '' then
      insert into public.chat_groups (kind, title, mentor_username, created_by)
      values ('mentor', coalesce((select full_name from public.profiles where lower(username) = lower(v_mentor) limit 1), v_mentor) || ' mentör grubu', v_mentor, v_mentor) on conflict do nothing;
    end if;
  end if;
end $$;
revoke all on function public.ensure_my_chat_groups() from public, anon;
grant execute on function public.ensure_my_chat_groups() to authenticated;

-- Canlı güncelleme
do $$ begin
  begin execute 'alter publication supabase_realtime add table public.chat_messages'; exception when others then null; end;
end $$;
