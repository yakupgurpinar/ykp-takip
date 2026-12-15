-- Süper Admin: Telegram / telefon bildirimi bağlı cihazları listeleme ve tamamen kaldırma
create or replace function public.admin_list_notify_devices()
returns table(chat_id bigint, username text, role text, chat_name text, linked_at timestamptz, active boolean, kind text, device text, last_ok_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Yalnızca Süper Admin'; end if;
  return query
  select l.chat_id, l.username, l.role, l.chat_name, l.linked_at, l.active,
         case when public.is_push_chat(l.chat_id) then 'push' else 'telegram' end,
         (select d.user_agent from public.push_devices d where d.chat_id = l.chat_id order by d.created_at desc limit 1),
         (select max(d.last_ok_at) from public.push_devices d where d.chat_id = l.chat_id)
  from public.telegram_links l
  order by l.username, l.role, l.linked_at desc;
end $$;

create or replace function public.admin_remove_notify_device(p_chat_id bigint, p_username text default null, p_role text default null)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_super_admin() then raise exception 'Yalnızca Süper Admin'; end if;
  if p_chat_id is null and p_username is null then raise exception 'Cihaz veya kullanıcı belirtilmeli'; end if;
  delete from public.telegram_links l
   where (p_chat_id is null or l.chat_id = p_chat_id)
     and (p_username is null or l.username = p_username)
     and (p_role is null or l.role = p_role);
  get diagnostics n = row_count;
  delete from public.push_devices d where public.is_push_chat(d.chat_id)
     and not exists (select 1 from public.telegram_links l where l.chat_id = d.chat_id);
  delete from public.push_outbox o where o.sent_at is null
     and not exists (select 1 from public.telegram_links l where l.chat_id = o.chat_id);
  return n;
end $$;

revoke all on function public.admin_list_notify_devices() from public, anon;
revoke all on function public.admin_remove_notify_device(bigint, text, text) from public, anon;
grant execute on function public.admin_list_notify_devices() to authenticated;
grant execute on function public.admin_remove_notify_device(bigint, text, text) to authenticated;
