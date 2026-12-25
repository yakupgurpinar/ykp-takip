-- RLS hız düzeltmeleri: auth/rol fonksiyonları satır başına değil sorgu başına bir kez hesaplanır,
-- aynı işlem için birden çok izin veren kural tek kurala birleştirilir (anlam aynı: OR), tekrar eden dizin kaldırılır.

-- 1) Satır başına yeniden hesaplanan kurallar
alter policy cur_select on public.curriculum_progress using (
  (select is_teacher()) or branch = (select p.branch from public.profiles p where p.auth_id = (select auth.uid()) limit 1));
alter policy pi_select on public.practice_items using (
  (select is_teacher()) or track = (select coalesce(p.track, 'LGS') from public.profiles p where p.auth_id = (select auth.uid()) limit 1));
alter policy att_s_select on public.attendance_sessions using (
  (select is_teacher()) or branch = (select p.branch from public.profiles p where p.auth_id = (select auth.uid()) limit 1));

-- 2) daily_logs: öğrenci + öğretmen kuralları birleşir
drop policy if exists logs_student_insert on public.daily_logs;
drop policy if exists logs_teacher_insert on public.daily_logs;
drop policy if exists logs_student_update on public.daily_logs;
drop policy if exists logs_teacher_update on public.daily_logs;
create policy logs_insert on public.daily_logs for insert to authenticated with check (
  ((select my_role()) = 'student' and student_username = (select my_username()) and log_entry_date_ok(log_date::date))
  or can_manage_student(student_username));
create policy logs_update on public.daily_logs for update to authenticated
  using (((select my_role()) = 'student' and student_username = (select my_username()) and log_entry_date_ok(log_date::date))
         or can_manage_student(student_username))
  with check ((student_username = (select my_username()) and log_entry_date_ok(log_date::date))
         or can_manage_student(student_username));

-- 3) homework_status: öğrenci + öğretmen kuralları birleşir
drop policy if exists hws_insert on public.homework_status;
drop policy if exists hws_teacher_insert on public.homework_status;
drop policy if exists hws_update on public.homework_status;
drop policy if exists hws_teacher_update on public.homework_status;
create policy hws_insert on public.homework_status for insert to authenticated with check (
  (student_username = (select my_username()) and (select my_role()) = 'student')
  or ((select is_teacher()) and can_check_homework(homework_id, student_username)));
create policy hws_update on public.homework_status for update to authenticated
  using (student_username = (select my_username()) or ((select is_teacher()) and can_check_homework(homework_id, student_username)))
  with check (student_username = (select my_username()) or ((select is_teacher()) and can_check_homework(homework_id, student_username)));

-- 4) schools: yazma kuralı SELECT'i de kapsıyordu; yalnız yazma işlemlerine ayrılır
drop policy if exists schools_write on public.schools;
create policy schools_insert on public.schools for insert to authenticated with check ((select is_platform_admin()));
create policy schools_update on public.schools for update to authenticated using ((select is_platform_admin())) with check ((select is_platform_admin()));
create policy schools_delete on public.schools for delete to authenticated using ((select is_platform_admin()));

-- 5) Eksik yabancı anahtar dizinleri
create index if not exists book_homeworks_assignment_id_idx on public.book_homeworks (assignment_id);
create index if not exists book_homeworks_book_id_idx on public.book_homeworks (book_id);
create index if not exists hw_templates_book_id_idx on public.hw_templates (book_id);

-- 6) profiles.username için iki özdeş dizin vardı; benzersizlik kısıtı (profiles_username_key) kalır
drop index if exists public.profiles_username_uq;
