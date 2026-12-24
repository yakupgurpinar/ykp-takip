-- v2.0 · Aşama a: Çok kurum (okul) altyapısı
-- Önce: yedek_v2a şemasına tüm tabloların kopyası alındı.

create table if not exists public.schools (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 120),
  slug       text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.schools (name, slug) select 'Ykp Kurs Merkezi', 'ykp' where not exists (select 1 from public.schools);
alter table public.schools enable row level security;

alter table public.profiles add column if not exists school_id uuid references public.schools(id);
alter table public.profiles add column if not exists is_platform_admin boolean not null default false;
update public.profiles set school_id = (select id from public.schools order by created_at limit 1) where school_id is null;
update public.profiles set is_platform_admin = true where lower(username) = 'yakup' and coalesce(is_super_admin, false);

create or replace function public.my_school() returns uuid language sql stable security definer set search_path = public as $$
  select school_id from public.profiles where auth_id = auth.uid() limit 1 $$;
create or replace function public.is_platform_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where auth_id = auth.uid() and coalesce(is_platform_admin, false)) $$;
create or replace function public.school_of_user(p text) returns uuid language sql stable security definer set search_path = public as $$
  select school_id from public.profiles where p is not null and lower(username) = lower(p) limit 1 $$;
create or replace function public.default_school() returns uuid language sql stable security definer set search_path = public as $$
  select id from public.schools order by created_at limit 1 $$;
grant execute on function public.my_school(), public.is_platform_admin() to authenticated;

create policy schools_select on public.schools for select to authenticated using (id = (select public.my_school()) or (select public.is_platform_admin()));
create policy schools_write on public.schools for all to authenticated using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
grant select, insert, update on public.schools to authenticated;

-- Yeni satıra kurum ata: önce ekleyenin kurumu, yoksa satırdaki kullanıcının kurumu
create or replace function public.set_school_id() returns trigger language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new); s uuid;
begin
  if new.school_id is not null then return new; end if;
  s := public.my_school();
  if s is null then
    s := coalesce(public.school_of_user(j->>'student_username'), public.school_of_user(j->>'username'),
                  public.school_of_user(j->>'teacher_username'), public.school_of_user(j->>'created_by'), public.school_of_user(j->>'sender'));
  end if;
  if s is null and j ? 'group_id' then select g.school_id into s from public.chat_groups g where g.id = (j->>'group_id')::uuid; end if;
  new.school_id := coalesce(s, public.default_school());
  return new;
end $$;

do $$
declare t text; first uuid := (select id from public.schools order by created_at limit 1);
begin
  foreach t in array array['announcement_reads','announcements','assignment_submissions','assignments','attendance_marks','attendance_sessions',
    'book_homeworks','books','branches','chat_groups','chat_messages','chat_reads','class_teachers','consents','curriculum_progress','daily_logs',
    'exam_results','help_requests','homework_status','hw_templates','meeting_slots','messages','password_requests','practice_attempts',
    'practice_items','profiles','student_coaching','student_goals','student_targets','subject_topics_extra','target_programs','telegram_links','user_presence'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('alter table public.%I add column if not exists school_id uuid references public.schools(id)', t);
    execute format('update public.%I set school_id = %L where school_id is null', t, first);
    execute format('alter table public.%I alter column school_id set not null', t);
    if not exists (select 1 from pg_trigger where tgname = 'trg_school_' || t) then
      execute format('create trigger %I before insert on public.%I for each row execute function public.set_school_id()', 'trg_school_' || t, t);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'kurum_siniri') then
      execute format('create policy kurum_siniri on public.%I as restrictive for all to authenticated using (school_id = (select public.my_school()) or (select public.is_platform_admin())) with check (school_id = (select public.my_school()) or (select public.is_platform_admin()))', t);
    end if;
    execute format('create index if not exists %I on public.%I (school_id)', t || '_school_idx', t);
  end loop;
end $$;

-- Kurum içi benzersizlik (eski tek-kurum anahtarları 2. kurum açılmadan önce kaldırılacak)
create unique index if not exists branches_school_name_uq on public.branches (school_id, name);
create unique index if not exists class_teachers_school_uq on public.class_teachers (school_id, branch, subject);
create unique index if not exists curriculum_progress_school_uq on public.curriculum_progress (school_id, branch, subject, topic);
create unique index if not exists subject_topics_extra_school_uq on public.subject_topics_extra (school_id, subject, grade, name);

-- Kullanıcılar kendi kurumunu / platform yetkisini değiştiremez
create or replace function public.protect_profile_columns() returns trigger language plpgsql security definer set search_path = public as $function$
begin
  if public.is_end_user() then
    if tg_op = 'INSERT' then
      new.auth_id := null;
      new.login_email := null;
      if not public.is_super_admin() then
        new.role := 'student';
        new.is_super_admin := false;
      end if;
      if not public.is_platform_admin() then
        new.is_platform_admin := false;
        new.school_id := public.my_school();
      end if;
    else
      new.auth_id := old.auth_id;
      new.login_email := old.login_email;
      new.username := old.username;
      if not public.is_super_admin() then
        new.role := old.role;
        new.is_super_admin := old.is_super_admin;
      end if;
      if not public.is_platform_admin() then
        new.is_platform_admin := old.is_platform_admin;
        new.school_id := old.school_id;
      end if;
    end if;
  end if;
  return new;
end $function$;

-- Kurum koduyla giriş (?okul=ykp); kod verilmezse eskisi gibi
create or replace function public.resolve_login(p_key text, p_role text, p_school text)
returns text language sql stable security definer set search_path = public as $$
  select p.login_email from public.profiles p
  where p.role = p_role and p.auth_id is not null and p.login_email is not null
    and (coalesce(p_school, '') = '' or p.school_id = (select s.id from public.schools s where s.slug = lower(trim(p_school)) and s.active))
    and (lower(p.username) = lower(trim(p_key)) or (p_role = 'student' and coalesce(p.student_no, '') <> '' and p.student_no::text = trim(p_key)))
  order by p.created_at limit 1 $$;
grant execute on function public.resolve_login(text, text, text) to anon, authenticated;

-- Platform yöneticisi için kurum özetleri
create or replace function public.platform_school_stats()
returns table (id uuid, name text, slug text, active boolean, created_at timestamptz, students bigint, teachers bigint, admins bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.slug, s.active, s.created_at,
    (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'student'),
    (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'teacher'),
    (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'teacher' and coalesce(p.is_super_admin, false))
  from public.schools s where public.is_platform_admin() order by s.created_at $$;
grant execute on function public.platform_school_stats() to authenticated;
