-- Uygulama hata kaydı: istemci ekranlarında oluşan hatalar (yalnızca Süper Admin okur/siler)
create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  username text, role text, app_version text,
  message text not null, source text, stack text, url text, user_agent text
);
alter table public.client_errors enable row level security;
drop policy if exists client_errors_insert on public.client_errors;
create policy client_errors_insert on public.client_errors for insert to anon, authenticated
  with check (length(message) <= 1000 and coalesce(length(stack),0) <= 4000 and coalesce(length(url),0) <= 500
    and coalesce(length(source),0) <= 500 and coalesce(length(user_agent),0) <= 300 and coalesce(length(username),0) <= 64);
drop policy if exists client_errors_select on public.client_errors;
create policy client_errors_select on public.client_errors for select to authenticated using (public.is_super_admin());
drop policy if exists client_errors_delete on public.client_errors;
create policy client_errors_delete on public.client_errors for delete to authenticated using (public.is_super_admin());
create index if not exists client_errors_created_idx on public.client_errors (created_at desc);
grant insert on public.client_errors to anon, authenticated;
grant select, delete on public.client_errors to authenticated;
