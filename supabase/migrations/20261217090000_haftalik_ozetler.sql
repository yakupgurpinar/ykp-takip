-- Haftalık veli özeti: devam + koçluk adımı eklendi; öğretmenlere pazartesi haftalık özet
create or replace function public.telegram_weekly_parent_report()
returns text language plpgsql security definer set search_path to 'public' as $function$
declare
  d   date := public.today_tr();
  d0  date := public.today_tr() - 6;
  s   public.telegram_settings;
  r   record;
  lk  record;
  v_goal int;
  v_sent int := 0;
  v_msg text;
begin
  if coalesce(public.telegram_token(), '') = '' then return 'Bot anahtarı yok.'; end if;
  select * into s from public.telegram_settings where id = 1;
  if s.id is null or not coalesce(s.parent_alerts, true) then return 'Veli bildirimleri kapalı.'; end if;

  for r in
    select p.username, coalesce(p.full_name, p.username) as full_name, coalesce(p.track, 'LGS') as track,
           coalesce((select sum(v.value::numeric) from public.daily_logs l, jsonb_each_text(l.counts) v
                      where l.student_username = p.username and l.log_date::date between d0 and d and v.value ~ '^\d+(\.\d+)?$'), 0)::int as total,
           (select count(distinct l.log_date) from public.daily_logs l where l.student_username = p.username and l.log_date::date between d0 and d) as active_days,
           (select json_agg(x) from (
              select l.log_date, (select coalesce(sum(v.value::numeric), 0) from jsonb_each_text(l.counts) v where v.value ~ '^\d+(\.\d+)?$') as n
              from public.daily_logs l where l.student_username = p.username and l.log_date::date between d0 and d) x) as days,
           (select count(*) from public.book_homeworks h where public.student_in_audience(p.username, h.track, h.branch, h.student_username) and h.due_date between d0 and d) as hw_due,
           (select count(*) from public.book_homeworks h join public.homework_status st on st.homework_id = h.id and st.student_username = p.username
             where public.student_in_audience(p.username, h.track, h.branch, h.student_username) and h.due_date between d0 and d
               and (st.teacher_status = 'complete' or (st.teacher_status is null and st.done))) as hw_done,
           (select count(*) from public.book_homeworks h join public.homework_status st on st.homework_id = h.id and st.student_username = p.username
             where public.student_in_audience(p.username, h.track, h.branch, h.student_username) and h.due_date between d0 and d
               and st.teacher_status in ('partial', 'missing')) as hw_bad,
           (select count(*) from public.book_homeworks h where public.student_in_audience(p.username, h.track, h.branch, h.student_username) and h.due_date between d + 1 and d + 7) as hw_next,
           (select e.exam_name || ': ' || round(e.net_total, 2) || ' net' from public.exam_results e
             where e.student_username = p.username and e.exam_date::date between d0 and d order by e.exam_date desc limit 1) as last_exam,
           (select count(*) from public.attendance_marks m join public.attendance_sessions se on se.id = m.session_id
             where m.student_username = p.username and se.session_date between d0 and d and m.status = 'absent') as att_abs,
           (select count(*) from public.attendance_marks m join public.attendance_sessions se on se.id = m.session_id
             where m.student_username = p.username and se.session_date between d0 and d and m.status = 'late') as att_late,
           (select c.action_task from public.student_coaching c
             where c.student_username = p.username and coalesce(c.action_task, '') <> '' and not coalesce(c.action_completed, false)) as task
    from public.profiles p
    where p.role = 'student'
      and exists (select 1 from public.telegram_links l where l.username = p.username and l.role = 'parent' and l.active)
  loop
    v_goal := coalesce((select g.daily_goal from public.student_goals g where g.student_username = r.username), case r.track when 'YKS' then s.yks_goal when 'LISE' then s.lise_goal when 'ORTA' then s.orta_goal else s.lgs_goal end);
    v_msg := format(E'📊 Haftalık Rapor — %s\n(%s – %s)\n\n📝 Toplam soru: %s (günlük ort. %s)\n📅 Kayıt girilen gün: %s/7\n🎯 Günlük hedef (%s) tutturulan gün: %s/7\n📋 Bu haftaki ödevler: %s/%s tamam%s\n🔜 Önümüzdeki 7 gün: %s ödev%s%s%s\n\n%s\n\nAyrıntılar: Ykp''s Takip › Veli girişi',
      r.full_name, to_char(d0, 'DD.MM'), to_char(d, 'DD.MM'),
      r.total, round(r.total / 7.0), r.active_days,
      v_goal, (select count(*) from json_array_elements(coalesce(r.days, '[]'::json)) x where (x->>'n')::numeric >= v_goal),
      r.hw_done, r.hw_due, case when r.hw_bad > 0 then format(' (⚠️ %s eksik/yapılmadı)', r.hw_bad) else '' end,
      r.hw_next,
      case when r.last_exam is not null then E'\n🧪 Son deneme: ' || r.last_exam else '' end,
      case when r.att_abs + r.att_late > 0 then format(E'\n🏫 Devam: %s gelmedi, %s geç kaldı', r.att_abs, r.att_late) else '' end,
      case when r.task is not null then E'\n🎯 Öğretmenin koçluk adımı: ' || left(r.task, 200) else '' end,
      case
        when r.active_days >= 6 and (r.hw_due = 0 or r.hw_done = r.hw_due) then '👏 Harika bir hafta! Emeğini takdir etmeniz motivasyonunu artıracaktır.'
        when r.active_days <= 3 then 'Bu hafta kayıt girilen gün az. Akşamları kısa bir "bugün kaydını girdin mi?" hatırlatması faydalı olur.'
        when r.hw_bad > 0 or r.hw_done < r.hw_due then 'Tamamlanmamış ödevler var; uygulamadan birlikte kontrol edebilirsiniz.'
        else 'İyi gidiyor; düzenini koruması için desteğiniz önemli.' end);
    for lk in select l.chat_id from public.telegram_links l
              where l.username = r.username and l.role = 'parent' and l.active
                and not exists (select 1 from public.telegram_send_log g where g.sent_on = d and g.chat_id = l.chat_id and g.kind = 'weekly_parent' and g.username = r.username)
    loop
      perform public.telegram_send(lk.chat_id, v_msg);
      insert into public.telegram_send_log (sent_on, chat_id, kind, username) values (d, lk.chat_id, 'weekly_parent', r.username) on conflict do nothing;
      v_sent := v_sent + 1;
    end loop;
  end loop;
  return format('%s haftalık veli raporu gönderildi.', v_sent);
end $function$;

create or replace function public.telegram_weekly_teacher_report()
returns text language plpgsql security definer set search_path to 'public' as $function$
declare
  d   date := public.today_tr();
  d0  date := public.today_tr() - 7;
  s   public.telegram_settings;
  t   record;
  lk  record;
  v_sent int := 0;
  v_msg text;
begin
  if coalesce(public.telegram_token(), '') = '' then return 'Bot anahtarı yok.'; end if;
  select * into s from public.telegram_settings where id = 1;
  if s.id is null or not coalesce(s.teacher_summary, true) then return 'Öğretmen özetleri kapalı.'; end if;

  for t in
    select p.username, coalesce(p.full_name, p.username) as full_name,
      (select count(*) from public.profiles st where st.role = 'student' and lower(coalesce(st.mentor_username, '')) = lower(p.username)) as mentees,
      (select count(*) from public.profiles st where st.role = 'student' and lower(coalesce(st.mentor_username, '')) = lower(p.username)
         and (select count(distinct l.log_date) from public.daily_logs l where l.student_username = st.username and l.log_date::date between d - 6 and d) <= 3) as risky,
      (select string_agg(x.full_name, ', ') from (select coalesce(st.full_name, st.username) as full_name from public.profiles st
         where st.role = 'student' and lower(coalesce(st.mentor_username, '')) = lower(p.username)
           and (select count(distinct l.log_date) from public.daily_logs l where l.student_username = st.username and l.log_date::date between d - 6 and d) <= 3
         order by 1 limit 5) x) as risky_names,
      (select count(*) from public.book_homeworks h
         join public.profiles st on st.role = 'student' and public.student_in_audience(st.username, h.track, h.branch, h.student_username)
         left join public.homework_status hs on hs.homework_id = h.id and hs.student_username = st.username
        where h.due_date between d0 and d and hs.teacher_status is null
          and exists (select 1 from public.class_teachers ct where lower(ct.teacher_username) = lower(p.username) and ct.subject = h.subject and ct.branch = st.branch)) as hw_wait,
      (select count(*) from (select distinct on (m.student_username) m.sender_role from public.messages m
         where lower(m.teacher_username) = lower(p.username) order by m.student_username, m.created_at desc) z where z.sender_role <> 'teacher') as msg_wait
    from public.profiles p
    where p.role = 'teacher'
      and exists (select 1 from public.telegram_links l where l.username = p.username and l.role = 'teacher' and l.active)
  loop
    if t.mentees = 0 and t.hw_wait = 0 and t.msg_wait = 0 then continue; end if;
    v_msg := format(E'🗓️ Haftalık Özet — %s\n(%s – %s)\n\n⚠️ Düzeni bozulan mentör öğrenci: %s/%s%s\n📋 Kontrol bekleyen ödev (öğrenci başına): %s\n💬 Yanıt bekleyen mesaj: %s\n\n%s',
      t.full_name, to_char(d - 6, 'DD.MM'), to_char(d, 'DD.MM'),
      t.risky, t.mentees, case when t.risky_names is not null then E'\n   ' || t.risky_names else '' end,
      t.hw_wait, t.msg_wait,
      case when t.msg_wait > 0 then 'Önce veli mesajlarını yanıtlamanızı öneririz; güven için en kritik konu.'
           when t.hw_wait > 0 then 'Konu Kontrolü sekmesinden bekleyen ödevleri hızlıca işaretleyebilirsiniz.'
           else 'Harika, bekleyen iş yok. İyi haftalar! 👏' end);
    for lk in select l.chat_id from public.telegram_links l
              where l.username = t.username and l.role = 'teacher' and l.active
                and not exists (select 1 from public.telegram_send_log g where g.sent_on = d and g.chat_id = l.chat_id and g.kind = 'weekly_teacher' and g.username = t.username)
    loop
      perform public.telegram_send(lk.chat_id, v_msg);
      insert into public.telegram_send_log (sent_on, chat_id, kind, username) values (d, lk.chat_id, 'weekly_teacher', t.username) on conflict do nothing;
      v_sent := v_sent + 1;
    end loop;
  end loop;
  return format('%s öğretmene haftalık özet gönderildi.', v_sent);
end $function$;

revoke all on function public.telegram_weekly_teacher_report() from public, anon, authenticated;
select cron.schedule('telegram-haftalik-ogretmen', '0 5 * * 1', 'select public.telegram_weekly_teacher_report();');
