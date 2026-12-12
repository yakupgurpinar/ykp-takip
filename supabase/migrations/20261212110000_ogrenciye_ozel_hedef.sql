-- =====================================================================
-- Günlük soru hedefleri: genel hedefler herkese aynı (sunucudan), öğrenciye özel hedef
-- =====================================================================
create table if not exists public.student_goals (
  student_username text primary key,
  daily_goal       int check (daily_goal is null or daily_goal between 1 and 2000),
  set_by           text not null default '',
  updated_at       timestamptz not null default now()
);
alter table public.student_goals enable row level security;
create policy sg_select on public.student_goals for select to authenticated using (
  public.is_teacher() or student_username = public.my_username());
grant select on public.student_goals to authenticated;
grant select, insert, update on public.student_goals to service_role;

create or replace function public.can_set_student_goal(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin() or (public.is_teacher() and exists (
    select 1 from public.profiles s where s.username = p_username and s.role = 'student' and (
      lower(coalesce(s.mentor_username, '')) = lower(coalesce(public.my_username(), '#'))
      or exists (select 1 from public.class_teachers c where c.branch = s.branch and lower(c.teacher_username) = lower(coalesce(public.my_username(), '#'))))))
$$;

create or replace function public.set_student_goal(p_username text, p_goal int)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.can_set_student_goal(p_username) then raise exception 'Bu öğrencinin hedefini değiştirme yetkiniz yok.'; end if;
  if p_goal is not null and (p_goal < 1 or p_goal > 2000) then raise exception 'Hedef 1–2000 arasında olmalı.'; end if;
  insert into public.student_goals (student_username, daily_goal, set_by, updated_at)
  values (p_username, p_goal, coalesce(public.my_username(), ''), now())
  on conflict (student_username) do update set daily_goal = excluded.daily_goal, set_by = excluded.set_by, updated_at = now();
  return 'ok';
end $$;

create or replace function public.get_goal_settings()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('lgs', coalesce(lgs_goal, 80), 'yks', coalesce(yks_goal, 150), 'orta', coalesce(orta_goal, 50), 'lise', coalesce(lise_goal, 100))
  from public.telegram_settings where id = 1
$$;

create or replace function public.set_goal_settings(p_lgs int, p_yks int, p_orta int, p_lise int)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Genel hedefleri yalnızca Süper Admin değiştirebilir.'; end if;
  update public.telegram_settings set
    lgs_goal = greatest(1, least(2000, p_lgs)), yks_goal = greatest(1, least(2000, p_yks)),
    orta_goal = greatest(1, least(2000, p_orta)), lise_goal = greatest(1, least(2000, p_lise))
  where id = 1;
  return 'ok';
end $$;
grant execute on function public.set_student_goal(text, int), public.get_goal_settings(), public.set_goal_settings(int, int, int, int), public.can_set_student_goal(text) to authenticated;

-- Telegram hatırlatma / rapor fonksiyonları öğrenciye özel hedefi kullansın
do $$
declare f text; d text;
begin
  foreach f in array array['telegram_daily_run','telegram_teacher_report','telegram_weekly_parent_report','telegram_first_reminder','monthly_parent_message'] loop
    select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = f and p.prokind = 'f' limit 1;
    if d is null or d like '%student_goals%' then continue; end if;
    d := regexp_replace(d, 'v_goal := (case (\w+)\.track when ''YKS''[^;]*);',
      'v_goal := coalesce((select g.daily_goal from public.student_goals g where g.student_username = \2.username), \1);', 'g');
    execute d;
  end loop;
end $$;
