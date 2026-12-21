-- Güvenlik sertleştirme (düzeltilmiş sürüm)
-- 1) SECURITY DEFINER fonksiyonları anon'a kapalı (girişten önce gereken 3 fonksiyon hariç)
-- 2) authenticated yalnızca uygulamanın çağırdığı fonksiyonları çalıştırabilir (gizli anahtar döndürenler kapalı)
do $$
declare f record;
  pre_login text[] := array['resolve_login','request_password_reset','get_goal_settings'];
  app_fns text[] := array['admin_list_notify_devices','admin_remove_notify_device','admin_system_status','approve_monthly_report','assignment_visible_to_me','attendance_session_branch','backup_restore_test','book_meeting','can_announce_branch','can_check_homework','can_manage_student','can_message','can_set_student_goal','can_take_attendance','can_teach_hw','can_teach_in','can_teach_subject','cancel_meeting','create_telegram_link_code','get_assignment_key','get_goal_settings','is_super_admin','is_teacher','log_entry_date_ok','make_backup','monthly_report_prepare_now','monthly_report_preview','my_role','my_subjects','my_username','push_register','push_test','push_unregister','request_password_reset','resolve_login','same_track_as_me','set_goal_settings','set_student_goal','student_in_audience','submit_assignment','telegram_send_test_summary'];
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef
  loop
    if not (f.proname = any(pre_login)) then
      execute format('revoke execute on function %s from public, anon', f.sig);
    end if;
    if f.proname = any(app_fns) then
      execute format('grant execute on function %s to authenticated', f.sig);
    else
      execute format('revoke execute on function %s from authenticated', f.sig);
    end if;
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('is_push_chat', 'protect_message')
  loop
    execute format('alter function %s set search_path = public', f.sig);
  end loop;
end $$;
