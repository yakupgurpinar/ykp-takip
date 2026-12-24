-- v2.0 · Platform yönetimi: aktif kurum, kurum üyeliği, kurum yöneticisi atama, denetim
-- Platform yöneticisi artık her an YALNIZCA aktif kurumunu görür (kurumlar karışmaz);
-- başka bir kurumu denetlemek için o kuruma geçer.

create table if not exists public.school_members (
  school_id  uuid not null references public.schools(id) on delete cascade,
  username   text not null,
  role       text not null default 'teacher' check (role in ('teacher')),
  created_at timestamptz not null default now(),
  primary key (school_id, username)
);
alter table public.school_members enable row level security;
drop policy if exists school_members_select on public.school_members;
create policy school_members_select on public.school_members for select to authenticated
  using (school_id = (select public.my_school()) or (select public.is_platform_admin()));
grant select on public.school_members to authenticated;

-- Platform yöneticisinin ana kurum üyeliği
insert into public.school_members (school_id, username)
select p.school_id, p.username from public.profiles p where coalesce(p.is_platform_admin, false)
on conflict do nothing;

-- Kurum sınırı: herkes yalnızca aktif kurumunu görür
do $$
declare t text;
begin
  for t in select tablename from pg_policies where schemaname = 'public' and policyname = 'kurum_siniri' and tablename <> 'profiles' loop
    execute format('alter policy kurum_siniri on public.%I using (school_id = (select public.my_school())) with check (school_id = (select public.my_school()))', t);
  end loop;
end $$;
-- Profiller: aktif kurumdakiler + bu kuruma üye olan (başka kurumdaki) öğretmenler görünür
alter policy kurum_siniri on public.profiles
  using (school_id = (select public.my_school())
         or exists (select 1 from public.school_members m where m.school_id = (select public.my_school()) and lower(m.username) = lower(profiles.username)))
  with check (school_id = (select public.my_school()) or (select public.is_platform_admin()));

-- Kurum koduyla giriş: üyeler de girebilir
create or replace function public.resolve_login(p_key text, p_role text, p_school text)
returns text language sql stable security definer set search_path = public as $$
  select p.login_email from public.profiles p
  where p.role = p_role and p.auth_id is not null and p.login_email is not null
    and (coalesce(p_school, '') = ''
         or p.school_id = (select s.id from public.schools s where s.slug = lower(trim(p_school)) and s.active)
         or exists (select 1 from public.school_members m join public.schools s on s.id = m.school_id
                    where s.slug = lower(trim(p_school)) and s.active and lower(m.username) = lower(p.username)))
    and (lower(p.username) = lower(trim(p_key)) or (p_role = 'student' and coalesce(p.student_no, '') <> '' and p.student_no::text = trim(p_key)))
  order by p.created_at limit 1 $$;

-- Kurum özetleri (platform yöneticileri sayılmaz)
drop function if exists public.platform_school_stats();
create function public.platform_school_stats()
returns table (id uuid, name text, slug text, active boolean, created_at timestamptz, students bigint, teachers bigint, admins bigint, admin_names text, i_am_member boolean, is_current boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.slug, s.active, s.created_at,
    (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'student'),
    (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'teacher' and not coalesce(p.is_platform_admin, false)),
    (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'teacher' and coalesce(p.is_super_admin, false) and not coalesce(p.is_platform_admin, false)),
    (select string_agg(coalesce(p.full_name, p.username) || ' (' || p.username || ')', ', ' order by p.username) from public.profiles p
       where p.school_id = s.id and p.role = 'teacher' and coalesce(p.is_super_admin, false) and not coalesce(p.is_platform_admin, false)),
    exists (select 1 from public.school_members m where m.school_id = s.id and lower(m.username) = lower(public.my_username())),
    s.id = public.my_school()
  from public.schools s where public.is_platform_admin() order by s.created_at $$;

-- Aktif kuruma geç (denetim / o kurumda çalışma)
create or replace function public.platform_switch_school(p_school uuid) returns text
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if not public.is_platform_admin() then raise exception 'Yalnızca platform yöneticisi.'; end if;
  select name into n from public.schools where id = p_school;
  if n is null then raise exception 'Kurum bulunamadı.'; end if;
  update public.profiles set school_id = p_school where auth_id = auth.uid();
  return n;
end $$;

-- Bir kurumun öğretmenleri (yönetici atamak için)
create or replace function public.platform_school_teachers(p_school uuid)
returns table (username text, full_name text, is_super_admin boolean, has_login boolean)
language sql stable security definer set search_path = public as $$
  select p.username, p.full_name, coalesce(p.is_super_admin, false), p.auth_id is not null
  from public.profiles p
  where public.is_platform_admin() and p.school_id = p_school and p.role = 'teacher' and not coalesce(p.is_platform_admin, false)
  order by p.full_name nulls last, p.username $$;

-- Kurum süper admini ata / kaldır
create or replace function public.platform_set_school_admin(p_school uuid, p_username text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Yalnızca platform yöneticisi.'; end if;
  update public.profiles set is_super_admin = p_on
  where school_id = p_school and role = 'teacher' and lower(username) = lower(p_username) and not coalesce(is_platform_admin, false);
  if not found then raise exception 'Bu kurumda böyle bir öğretmen yok.'; end if;
end $$;

-- Kendini bir kurumda öğretmen olarak tanımla / çıkar
create or replace function public.platform_set_membership(p_school uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me text := public.my_username();
begin
  if not public.is_platform_admin() then raise exception 'Yalnızca platform yöneticisi.'; end if;
  if p_on then
    insert into public.school_members (school_id, username) values (p_school, me) on conflict do nothing;
  else
    if p_school = public.my_school() then raise exception 'Aktif kurumunuzdan çıkamazsınız; önce başka bir kuruma geçin.'; end if;
    delete from public.school_members where school_id = p_school and lower(username) = lower(me);
  end if;
end $$;

-- Kurumu aç / kapat
create or replace function public.platform_set_school_active(p_school uuid, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Yalnızca platform yöneticisi.'; end if;
  if not p_active and p_school = public.my_school() then raise exception 'Aktif kurumunuzu kapatamazsınız.'; end if;
  update public.schools set active = p_active where id = p_school;
end $$;

revoke execute on function public.platform_switch_school(uuid), public.platform_school_teachers(uuid), public.platform_set_school_admin(uuid, text, boolean),
  public.platform_set_membership(uuid, boolean), public.platform_set_school_active(uuid, boolean), public.platform_school_stats() from public, anon;
grant execute on function public.platform_switch_school(uuid), public.platform_school_teachers(uuid), public.platform_set_school_admin(uuid, text, boolean),
  public.platform_set_membership(uuid, boolean), public.platform_set_school_active(uuid, boolean), public.platform_school_stats() to authenticated;
