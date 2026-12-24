-- v2.0 · Aşama a-2: SECURITY DEFINER fonksiyonlarında kurum sınırı denetimi

create or replace function public.same_school(p_username text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_platform_admin() or public.school_of_user(p_username) = public.my_school() $$;

-- Hedef öğrenci kendi kurumunda olmalı
create or replace function public.can_manage_student(p_username text) returns boolean language sql stable security definer set search_path = public as $function$
  select public.same_school(p_username) and (public.is_super_admin() or exists (
    select 1 from public.profiles s
    where s.username = p_username and s.role = 'student'
      and lower(coalesce(s.mentor_username, '')) = lower(coalesce(public.my_username(), '#'))
      and public.is_teacher()))
$function$;

create or replace function public.can_set_student_goal(p_username text) returns boolean language sql stable security definer set search_path = public as $function$
  select public.same_school(p_username) and (public.is_super_admin() or (public.is_teacher() and exists (
    select 1 from public.profiles s where s.username = p_username and s.role = 'student' and (
      lower(coalesce(s.mentor_username, '')) = lower(coalesce(public.my_username(), '#'))
      or exists (select 1 from public.class_teachers c where c.branch = s.branch and c.school_id = s.school_id and lower(c.teacher_username) = lower(coalesce(public.my_username(), '#')))))))
$function$;

create or replace function public.can_check_homework(p_homework uuid, p_student text) returns boolean language sql stable security definer set search_path = public as $function$
  select public.same_school(p_student) and (public.is_super_admin()
      or public.can_manage_student(p_student)
      or exists (select 1 from public.book_homeworks h
                 where h.id = p_homework and h.school_id = public.school_of_user(p_student)
                   and public.can_teach_in(h.subject, (select branch from public.profiles where username = p_student))))
$function$;

create or replace function public.can_teach_hw(p_subject text, p_branch text, p_student text) returns boolean language sql stable security definer set search_path = public as $function$
  select (coalesce(p_student, '') = '' or public.same_school(p_student)) and (public.is_super_admin() or case
    when coalesce(p_student, '') <> '' then public.can_teach_in(p_subject, (select branch from public.profiles where username = p_student))
    when coalesce(p_branch, '') <> '' then public.can_teach_in(p_subject, p_branch)
    else false end)
$function$;

create or replace function public.can_teach_in(p_subject text, p_branch text) returns boolean language sql stable security definer set search_path = public as $function$
  select public.is_super_admin() or (public.is_teacher() and exists (
    select 1 from public.class_teachers c
    where c.subject = p_subject and c.branch = coalesce(p_branch, '') and c.school_id = public.my_school()
      and lower(c.teacher_username) = lower(coalesce(public.my_username(), '#'))))
$function$;

create or replace function public.can_announce_branch(p_branch text) returns boolean language sql stable security definer set search_path = public as $function$
  select public.is_super_admin() or (public.is_teacher() and coalesce(p_branch, '') <> '' and (
    exists (select 1 from public.class_teachers c where c.branch = p_branch and c.school_id = public.my_school() and lower(c.teacher_username) = lower(public.my_username()))
    or exists (select 1 from public.profiles s where s.role = 'student' and s.branch = p_branch and s.school_id = public.my_school() and lower(coalesce(s.mentor_username, '')) = lower(public.my_username()))))
$function$;

create or replace function public.can_message(p_student text, p_teacher text) returns boolean language sql stable security definer set search_path = public as $function$
  select exists (
    select 1 from public.profiles s where s.username = p_student and s.role = 'student'
      and s.school_id = public.school_of_user(p_teacher) and (
      lower(coalesce(s.mentor_username, '')) = lower(p_teacher)
      or exists (select 1 from public.class_teachers c where c.branch = s.branch and c.school_id = s.school_id and lower(c.teacher_username) = lower(p_teacher))
      or exists (select 1 from public.profiles t where lower(t.username) = lower(p_teacher) and t.role = 'teacher' and coalesce(t.is_super_admin, false))))
$function$;

create or replace function public.chat_group_access(p_group uuid) returns boolean language sql stable security definer set search_path = public as $function$
  select exists (
    select 1 from public.chat_groups g
    left join public.profiles me on me.username = public.my_username()
    where g.id = p_group and (g.school_id = me.school_id or public.is_platform_admin()) and (
      public.is_super_admin()
      or (g.kind = 'class' and (
            (public.my_role() = 'student' and coalesce(me.branch, '') = g.branch)
            or exists (select 1 from public.class_teachers c where c.branch = g.branch and c.school_id = g.school_id and lower(c.teacher_username) = lower(public.my_username()))
            or exists (select 1 from public.profiles s where s.role = 'student' and s.branch = g.branch and s.school_id = g.school_id and lower(coalesce(s.mentor_username, '')) = lower(public.my_username()))))
      or (g.kind = 'mentor' and (
            lower(g.mentor_username) = lower(public.my_username())
            or (public.my_role() = 'student' and lower(coalesce(me.mentor_username, '')) = lower(g.mentor_username))))
      or (g.kind = 'custom' and (lower(public.my_username()) = any (select lower(x) from unnest(g.members) x) or lower(g.created_by) = lower(public.my_username())))
    ))
$function$;

-- Sınıf / mentör grupları kurum içinde benzersiz
drop index if exists public.chat_groups_class_uq;
drop index if exists public.chat_groups_mentor_uq;
create unique index if not exists chat_groups_class_uq on public.chat_groups (school_id, branch) where kind = 'class';
create unique index if not exists chat_groups_mentor_uq on public.chat_groups (school_id, lower(mentor_username)) where kind = 'mentor';

-- Hedef kitle: kurum da eşleşmeli
create or replace function public.student_in_audience(p_username text, p_track text, p_branch text, p_student text, p_school uuid) returns boolean language sql stable security definer set search_path = public as $function$
  select exists (
    select 1 from public.profiles p
    where p.username = p_username and p.role = 'student' and p.school_id = p_school
      and coalesce(p.track, 'LGS') = p_track
      and (coalesce(p_branch, '') = '' or p.branch = p_branch)
      and (coalesce(p_student, '') = '' or p.username = p_student))
$function$;

-- Otomatik bildirim / rapor fonksiyonlarını kurum-duyarlı hâle getir
do $$
declare r record; d text; n text;
begin
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('monthly_parent_message','telegram_homework_run','telegram_weekly_parent_report','telegram_weekly_teacher_report','trg_book_homework_notify','trg_announcement_notify','trg_assignment_notify') loop
    d := pg_get_functiondef(r.oid);
    n := regexp_replace(d, 'student_in_audience\(([a-z_.]+), h\.track, h\.branch, h\.student_username\)', 'student_in_audience(\1, h.track, h.branch, h.student_username, h.school_id)', 'g');
    n := regexp_replace(n, 'student_in_audience\(([a-z_.]+), new\.track, new\.branch, new\.student_username\)', 'student_in_audience(\1, new.track, new.branch, new.student_username, new.school_id)', 'g');
    n := replace(n, '(new.branch = '''' or p.branch = new.branch)', '((new.branch = '''' or p.branch = new.branch) and p.school_id = new.school_id)');
    n := replace(n, 'ct.branch = st.branch)', 'ct.branch = st.branch and ct.school_id = st.school_id)');
    if n <> d then execute n; end if;
  end loop;
end $$;

-- Platform geneli ayar / yedek / rapor işlemleri yalnızca platform yöneticisine
do $$
declare r record; d text;
begin
  for r in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in
    ('admin_list_notify_devices','admin_remove_notify_device','admin_system_status','approve_monthly_report','backup_restore_test',
     'make_backup','monthly_report_prepare_now','monthly_report_preview','set_goal_settings','telegram_send_test_summary') loop
    d := pg_get_functiondef(r.oid);
    execute regexp_replace(d, '(public\.)?is_super_admin\(\)', 'public.is_platform_admin()', 'g');
  end loop;
end $$;

alter policy app_settings_insert on public.app_settings with check ((select public.is_platform_admin()));
alter policy app_settings_update on public.app_settings using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
alter policy backups_select on public.backups using ((select public.is_platform_admin()));
alter policy client_errors_select on public.client_errors using ((select public.is_platform_admin()));
alter policy client_errors_delete on public.client_errors using ((select public.is_platform_admin()));
alter policy mrb_select on public.monthly_report_batches using ((select public.is_platform_admin()));
alter policy tg_log_select on public.telegram_send_log using ((select public.is_platform_admin()));
alter policy tg_settings_update on public.telegram_settings using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
