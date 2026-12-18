-- Kişiye özel ödev verildiğinde veliye de Telegram bildirimi
create or replace function public.trg_book_homework_notify()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare lk record; v_book text; v_name text; v_teacher text; s public.telegram_settings;
begin
  if coalesce(public.telegram_token(), '') = '' then return new; end if;
  select title into v_book from public.books where id = new.book_id;
  for lk in
    select distinct l.chat_id from public.telegram_links l
    where l.role = 'student' and l.active
      and public.student_in_audience(l.username, new.track, new.branch, new.student_username)
  loop
    perform public.telegram_send(lk.chat_id,
      format(E'%s (%s): %s%s%s%s\n\nYapınca uygulamada "Ödev Planı" sekmesinden işaretle.',
        case when coalesce(new.student_username, '') <> '' then '⭐ Sana özel ödev' else '📋 Yeni ödev' end,
        new.subject, new.title,
        case when v_book is not null then E'\n📗 ' || v_book else '' end,
        case when new.due_date is not null then E'\n⏰ Son gün: ' || to_char(new.due_date, 'DD.MM.YYYY') else '' end,
        case when new.note <> '' then E'\n📝 ' || new.note else '' end));
  end loop;
  if coalesce(new.student_username, '') <> '' then
    select * into s from public.telegram_settings where id = 1;
    if s.id is null or coalesce(s.parent_alerts, true) then
      select coalesce(full_name, username) into v_name from public.profiles where username = new.student_username;
      select coalesce(full_name, username) into v_teacher from public.profiles where username = new.created_by;
      for lk in
        select distinct l.chat_id from public.telegram_links l
        where l.role = 'parent' and l.active and l.username = new.student_username
      loop
        perform public.telegram_send(lk.chat_id,
          format(E'⭐ %s için kişiye özel ödev%s\n\n%s: %s%s%s%s',
            coalesce(v_name, new.student_username),
            case when v_teacher is not null then ' (' || v_teacher || ')' else '' end,
            new.subject, new.title,
            case when v_book is not null then E'\n📗 ' || v_book else '' end,
            case when new.due_date is not null then E'\n⏰ Son gün: ' || to_char(new.due_date, 'DD.MM.YYYY') else '' end,
            case when new.note <> '' then E'\n📝 Öğretmen notu: ' || new.note else '' end));
      end loop;
    end if;
  end if;
  return new;
exception when others then
  return new;
end $function$;
