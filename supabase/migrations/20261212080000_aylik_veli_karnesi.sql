-- =====================================================================
-- Aylık veli karnesi: her ayın 1'inde 17:00'de geçen ayın özeti
-- (Telegram + telefon bildirimi) ve uygulamadaki PDF karnenin bağlantısı
-- =====================================================================
create or replace function public.telegram_monthly_parent_report(p_month date default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  m0  date := coalesce(date_trunc('month', p_month)::date, (date_trunc('month', public.today_tr()) - interval '1 month')::date);
  m1  date;
  nd  int;
  s   public.telegram_settings;
  r   record;
  lk  record;
  v_goal int;
  v_sent int := 0;
  v_msg text;
  v_months text[] := array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  v_link text;
begin
  if coalesce(public.telegram_token(), '') = '' then return 'Bot anahtarı yok.'; end if;
  select * into s from public.telegram_settings where id = 1;
  if s.id is null or not coalesce(s.parent_alerts, true) then return 'Veli bildirimleri kapalı.'; end if;
  m1 := (m0 + interval '1 month')::date - 1;
  nd := m1 - m0 + 1;
  v_link := 'https://yakupgurpinar.github.io/lgs-ogrenci-takip/?karne=' || to_char(m0, 'YYYY-MM');

  for r in
    with base as (
      select p.username, coalesce(p.full_name, p.username) as full_name, coalesce(p.track, 'LGS') as track
      from public.profiles p
      where p.role = 'student'
        and exists (select 1 from public.telegram_links l where l.username = p.username and l.role = 'parent' and l.active)
    )
    select b.*,
      (select coalesce(sum(v.value::numeric), 0) from public.daily_logs l, jsonb_each_text(l.counts) v
        where l.student_username = b.username and l.log_date::date between m0 and m1 and v.value ~ '^\d+(\.\d+)?$')::int as total,
      (select coalesce(sum(v.value::numeric), 0) from public.daily_logs l, jsonb_each_text(l.counts) v
        where l.student_username = b.username and l.log_date::date between (m0 - interval '1 month')::date and m0 - 1 and v.value ~ '^\d+(\.\d+)?$')::int as prev_total,
      (select json_agg(x.n) from (
         select (select coalesce(sum(v.value::numeric), 0) from jsonb_each_text(l.counts) v where v.value ~ '^\d+(\.\d+)?$') as n
         from public.daily_logs l where l.student_username = b.username and l.log_date::date between m0 and m1) x) as days,
      (select count(*) from public.book_homeworks h where public.student_in_audience(b.username, h.track, h.branch, h.student_username) and h.due_date between m0 and m1) as hw_due,
      (select count(*) from public.book_homeworks h join public.homework_status st on st.homework_id = h.id and st.student_username = b.username
        where public.student_in_audience(b.username, h.track, h.branch, h.student_username) and h.due_date between m0 and m1
          and (st.teacher_status = 'complete' or (st.teacher_status is null and st.done))) as hw_done,
      (select count(*) from public.exam_results e where e.student_username = b.username and e.exam_date::date between m0 and m1) as ex_n,
      (select round(avg(e.net_total), 2) from public.exam_results e where e.student_username = b.username and e.exam_date::date between m0 and m1) as ex_avg,
      (select round(avg(e.net_total), 2) from public.exam_results e where e.student_username = b.username and e.exam_date::date between (m0 - interval '1 month')::date and m0 - 1) as ex_prev,
      (select count(*) from public.attendance_marks am join public.attendance_sessions se on se.id = am.session_id
        where am.student_username = b.username and se.session_date between m0 and m1) as att_n,
      (select count(*) from public.attendance_marks am join public.attendance_sessions se on se.id = am.session_id
        where am.student_username = b.username and se.session_date between m0 and m1 and am.status = 'absent') as att_abs
    from base b
  loop
    v_goal := case r.track when 'YKS' then s.yks_goal when 'LISE' then s.lise_goal when 'ORTA' then s.orta_goal else s.lgs_goal end;
    v_msg := format(E'📄 %s Ayı Karnesi — %s\n\n📝 Toplam soru: %s (günlük ort. %s)%s\n🎯 Günlük hedef (%s) tutturulan gün: %s/%s\n📅 Kayıt girilen gün: %s/%s\n📋 Ödevler: %s%s%s%s\n\nKarnenin tamamı (grafikler, ders ders dağılım, konu eksikleri, rozetler) — PDF olarak indirebilirsiniz:\n%s\n(Veli girişi yaptıktan sonra karne açılır.)',
      v_months[extract(month from m0)::int], r.full_name,
      r.total, round(r.total::numeric / nd),
      case when r.prev_total > 0 then format(' • önceki aya göre %s%%%s', case when r.total >= r.prev_total then '+' else '' end, round((r.total - r.prev_total) * 100.0 / r.prev_total)) else '' end,
      v_goal, (select count(*) from json_array_elements(coalesce(r.days, '[]'::json)) x where (x #>> '{}')::numeric >= v_goal), nd,
      (select count(*) from json_array_elements(coalesce(r.days, '[]'::json)) x where (x #>> '{}')::numeric > 0), nd,
      case when r.hw_due > 0 then format('%s/%s tamam (%%%s)', r.hw_done, r.hw_due, round(r.hw_done * 100.0 / r.hw_due)) else 'bu ay ödev yok' end,
      case when r.ex_n > 0 then format(E'\n🧪 Deneme: %s adet, ortalama %s net%s', r.ex_n, r.ex_avg, case when r.ex_prev is not null then format(' (önceki ay %s)', r.ex_prev) else '' end) else '' end,
      case when r.att_n > 0 then format(E'\n✅ Devam: %s yoklamanın %s''inde yoktu', r.att_n, r.att_abs) else '' end,
      '',
      v_link);
    for lk in select l.chat_id from public.telegram_links l
              where l.username = r.username and l.role = 'parent' and l.active
                and not exists (select 1 from public.telegram_send_log g where g.sent_on = m1 and g.chat_id = l.chat_id and g.kind = 'monthly_parent' and g.username = r.username)
    loop
      perform public.telegram_send(lk.chat_id, v_msg);
      insert into public.telegram_send_log (sent_on, chat_id, kind, username) values (m1, lk.chat_id, 'monthly_parent', r.username) on conflict do nothing;
      v_sent := v_sent + 1;
    end loop;
  end loop;
  return format('%s aylık veli karnesi gönderildi (%s).', v_sent, to_char(m0, 'YYYY-MM'));
end $$;

select cron.schedule('telegram-aylik-karne', '0 14 1 * *', 'select public.telegram_monthly_parent_report()');
-- =====================================================================
-- Aylık veli karnesi: göndermeden önce Süper Admin onayı
-- Her ayın 1'inde 09:00'da geçen ayın mesajları hazırlanır, adminlere
-- "onay bekliyor" bildirimi gider. Admin uygulamadan önizleyip onaylayınca
-- velilere gönderilir. Onaylanmazsa her sabah hatırlatılır.
-- =====================================================================
create table if not exists public.monthly_report_batches (
  month       date primary key,
  status      text not null default 'pending' check (status in ('pending', 'sent', 'skipped')),
  recipients  int not null default 0,
  prepared_at timestamptz not null default now(),
  decided_by  text,
  decided_at  timestamptz,
  sent_count  int
);
alter table public.monthly_report_batches enable row level security;
create policy mrb_select on public.monthly_report_batches for select to authenticated using (public.is_super_admin());
grant select on public.monthly_report_batches to authenticated;
grant select, insert, update on public.monthly_report_batches to service_role;

-- Tek öğrencinin aylık mesajı
create or replace function public.monthly_parent_message(p_username text, p_month date)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  m0 date := date_trunc('month', p_month)::date;
  m1 date := (date_trunc('month', p_month) + interval '1 month')::date - 1;
  nd int;
  s public.telegram_settings;
  p record;
  v_goal int; v_total int; v_prev int; v_days numeric[];
  hw_due int; hw_done int; ex_n int; ex_avg numeric; ex_prev numeric; att_n int; att_abs int;
  v_months text[] := array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
begin
  nd := m1 - m0 + 1;
  select * into s from public.telegram_settings where id = 1;
  select username, coalesce(full_name, username) as full_name, coalesce(track, 'LGS') as track into p from public.profiles where username = p_username;
  if p.username is null then return null; end if;
  v_goal := case p.track when 'YKS' then s.yks_goal when 'LISE' then s.lise_goal when 'ORTA' then s.orta_goal else s.lgs_goal end;
  select coalesce(array_agg(t.n), '{}') into v_days from (
    select (select coalesce(sum(v.value::numeric), 0) from jsonb_each_text(l.counts) v where v.value ~ '^\d+(\.\d+)?$') as n
    from public.daily_logs l where l.student_username = p_username and l.log_date::date between m0 and m1) t;
  select coalesce(sum(x), 0)::int into v_total from unnest(v_days) x;
  select coalesce(sum(v.value::numeric), 0)::int into v_prev from public.daily_logs l, jsonb_each_text(l.counts) v
    where l.student_username = p_username and l.log_date::date between (m0 - interval '1 month')::date and m0 - 1 and v.value ~ '^\d+(\.\d+)?$';
  select count(*) into hw_due from public.book_homeworks h where public.student_in_audience(p_username, h.track, h.branch, h.student_username) and h.due_date between m0 and m1;
  select count(*) into hw_done from public.book_homeworks h join public.homework_status st on st.homework_id = h.id and st.student_username = p_username
    where public.student_in_audience(p_username, h.track, h.branch, h.student_username) and h.due_date between m0 and m1
      and (st.teacher_status = 'complete' or (st.teacher_status is null and st.done));
  select count(*), round(avg(net_total), 2) into ex_n, ex_avg from public.exam_results where student_username = p_username and exam_date::date between m0 and m1;
  select round(avg(net_total), 2) into ex_prev from public.exam_results where student_username = p_username and exam_date::date between (m0 - interval '1 month')::date and m0 - 1;
  select count(*), count(*) filter (where am.status = 'absent') into att_n, att_abs
    from public.attendance_marks am join public.attendance_sessions se on se.id = am.session_id
    where am.student_username = p_username and se.session_date between m0 and m1;
  return format(E'📄 %s Ayı Karnesi — %s\n\n📝 Toplam soru: %s (günlük ort. %s)%s\n🎯 Günlük hedef (%s) tutturulan gün: %s/%s\n📅 Kayıt girilen gün: %s/%s\n📋 Ödevler: %s%s%s\n\nKarnenin tamamı (grafikler, ders ders dağılım, konu eksikleri, rozetler) — PDF olarak indirebilirsiniz:\n%s\n(Veli girişi yaptıktan sonra karne açılır.)',
    v_months[extract(month from m0)::int], p.full_name,
    v_total, round(v_total::numeric / nd),
    case when v_prev > 0 then format(' • önceki aya göre %s%%%s', case when v_total >= v_prev then '+' else '' end, round((v_total - v_prev) * 100.0 / v_prev)) else '' end,
    v_goal, (select count(*) from unnest(v_days) x where x >= v_goal), nd,
    (select count(*) from unnest(v_days) x where x > 0), nd,
    case when hw_due > 0 then format('%s/%s tamam (%%%s)', hw_done, hw_due, round(hw_done * 100.0 / hw_due)) else 'bu ay ödev yok' end,
    case when ex_n > 0 then format(E'\n🧪 Deneme: %s adet, ortalama %s net%s', ex_n, ex_avg, case when ex_prev is not null then format(' (önceki ay %s)', ex_prev) else '' end) else '' end,
    case when att_n > 0 then format(E'\n✅ Devam: %s yoklamanın %s''inde yoktu', att_n, att_abs) else '' end,
    'https://yakupgurpinar.github.io/lgs-ogrenci-takip/?karne=' || to_char(m0, 'YYYY-MM'));
end $$;

-- Gönderim (yalnızca onay fonksiyonu çağırır)
create or replace function public.telegram_monthly_parent_report(p_month date default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  m0 date := coalesce(date_trunc('month', p_month)::date, (date_trunc('month', public.today_tr()) - interval '1 month')::date);
  m1 date := (m0 + interval '1 month')::date - 1;
  r record; lk record; v_msg text; v_sent int := 0;
begin
  if coalesce(public.telegram_token(), '') = '' then return 'Bot anahtarı yok.'; end if;
  for r in select p.username from public.profiles p
           where p.role = 'student' and exists (select 1 from public.telegram_links l where l.username = p.username and l.role = 'parent' and l.active)
  loop
    v_msg := public.monthly_parent_message(r.username, m0);
    if v_msg is null then continue; end if;
    for lk in select l.chat_id from public.telegram_links l
              where l.username = r.username and l.role = 'parent' and l.active
                and not exists (select 1 from public.telegram_send_log g where g.sent_on = m1 and g.chat_id = l.chat_id and g.kind = 'monthly_parent' and g.username = r.username)
    loop
      perform public.telegram_send(lk.chat_id, v_msg);
      insert into public.telegram_send_log (sent_on, chat_id, kind, username) values (m1, lk.chat_id, 'monthly_parent', r.username) on conflict do nothing;
      v_sent := v_sent + 1;
    end loop;
  end loop;
  return v_sent::text;
end $$;

create or replace function public.monthly_notify_admins(p_text text, p_kind text)
returns int language plpgsql security definer set search_path = public as $$
declare lk record; n int := 0; d date := public.today_tr();
begin
  for lk in select l.chat_id from public.telegram_links l join public.profiles t on lower(t.username) = lower(l.username)
            where l.active and l.role = 'teacher' and t.role = 'teacher' and coalesce(t.is_super_admin, false)
              and not exists (select 1 from public.telegram_send_log g where g.sent_on = d and g.chat_id = l.chat_id and g.kind = p_kind and g.username = '')
  loop
    perform public.telegram_send(lk.chat_id, p_text);
    insert into public.telegram_send_log (sent_on, chat_id, kind, username) values (d, lk.chat_id, p_kind, '') on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Hazırlık: bekleyen bir onay kaydı açar ve adminlere haber verir
create or replace function public.monthly_report_prepare(p_month date default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  m0 date := coalesce(date_trunc('month', p_month)::date, (date_trunc('month', public.today_tr()) - interval '1 month')::date);
  v_n int;
  v_months text[] := array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
begin
  if exists (select 1 from public.monthly_report_batches where month = m0) then return 'zaten var'; end if;
  select count(distinct p.username) into v_n from public.profiles p
    where p.role = 'student' and exists (select 1 from public.telegram_links l where l.username = p.username and l.role = 'parent' and l.active);
  insert into public.monthly_report_batches (month, status, recipients) values (m0, 'pending', v_n);
  perform public.monthly_notify_admins(format(E'📄 Aylık veli karneleri onay bekliyor\n\n%s ayı karnesi %s veliye gönderilmeye hazır. Mesajlar siz onaylayınca gidecek.\n\nUygulamada: Kullanıcı & Ayarlar › Aylık Karne Onayı',
    v_months[extract(month from m0)::int], v_n), 'monthly_approval');
  return 'hazırlandı';
end $$;

-- Her sabah: ayın 1'inde hazırla, bekleyen varsa hatırlat
create or replace function public.monthly_report_daily()
returns text language plpgsql security definer set search_path = public as $$
declare b record; v_months text[] := array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
begin
  if extract(day from public.today_tr()) = 1 then
    return public.monthly_report_prepare(null);
  end if;
  for b in select * from public.monthly_report_batches where status = 'pending' and prepared_at < now() - interval '20 hours' and month >= public.today_tr() - 70 loop
    perform public.monthly_notify_admins(format(E'⏳ Hatırlatma: %s ayı veli karneleri hâlâ onayınızı bekliyor (%s veli).\nUygulamada: Kullanıcı & Ayarlar › Aylık Karne Onayı',
      v_months[extract(month from b.month)::int], b.recipients), 'monthly_approval_remind');
  end loop;
  return 'ok';
end $$;

-- Admin kararı
create or replace function public.approve_monthly_report(p_month date, p_send boolean)
returns text language plpgsql security definer set search_path = public as $$
declare b public.monthly_report_batches; v_n text;
begin
  if not public.is_super_admin() then raise exception 'Bu işlem yalnızca Süper Admin içindir.'; end if;
  select * into b from public.monthly_report_batches where month = date_trunc('month', p_month)::date for update;
  if b.month is null then raise exception 'Bu ay için hazırlanmış karne yok.'; end if;
  if b.status <> 'pending' then raise exception 'Bu ayın karnesi zaten %.', case b.status when 'sent' then 'gönderildi' else 'atlandı' end; end if;
  if p_send then
    v_n := public.telegram_monthly_parent_report(b.month);
    update public.monthly_report_batches set status = 'sent', decided_by = public.my_username(), decided_at = now(), sent_count = nullif(v_n, '')::int where month = b.month;
    return v_n;
  else
    update public.monthly_report_batches set status = 'skipped', decided_by = public.my_username(), decided_at = now() where month = b.month;
    return 'atlandı';
  end if;
end $$;

-- Admin önizlemesi (ayın karnesi henüz hazırlanmadıysa hazırlar)
create or replace function public.monthly_report_preview(p_month date)
returns table (username text, full_name text, branch text, parents int, message text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Bu işlem yalnızca Süper Admin içindir.'; end if;
  return query
    select p.username, coalesce(p.full_name, p.username), coalesce(p.branch, ''),
           (select count(*)::int from public.telegram_links l where l.username = p.username and l.role = 'parent' and l.active),
           public.monthly_parent_message(p.username, date_trunc('month', p_month)::date)
    from public.profiles p
    where p.role = 'student' and exists (select 1 from public.telegram_links l where l.username = p.username and l.role = 'parent' and l.active)
    order by p.branch, p.full_name;
end $$;

create or replace function public.monthly_report_prepare_now(p_month date)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Bu işlem yalnızca Süper Admin içindir.'; end if;
  return public.monthly_report_prepare(p_month);
end $$;

revoke execute on function public.telegram_monthly_parent_report(date) from public, anon, authenticated;
revoke execute on function public.monthly_report_prepare(date) from public, anon, authenticated;
revoke execute on function public.monthly_report_daily() from public, anon, authenticated;
revoke execute on function public.monthly_notify_admins(text, text) from public, anon, authenticated;
revoke execute on function public.monthly_parent_message(text, date) from public, anon, authenticated;
grant execute on function public.approve_monthly_report(date, boolean), public.monthly_report_preview(date), public.monthly_report_prepare_now(date) to authenticated;

-- Doğrudan gönderim yerine: her sabah 09:00 (TR) hazırlık / hatırlatma
select cron.schedule('telegram-aylik-karne', '0 6 * * *', 'select public.monthly_report_daily()');
