-- Öğretmenin konu listesine eklediği ek konular (konu bazlı ödev kontrolü)
create table if not exists public.subject_topics_extra (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  grade int not null default 0,
  name text not null check (char_length(name) between 1 and 80),
  after_topic text not null default '',
  created_by text not null default coalesce(public.my_username(), ''),
  created_at timestamptz not null default now(),
  unique (subject, grade, name)
);
alter table public.subject_topics_extra enable row level security;
create policy ste_select on public.subject_topics_extra for select to authenticated using (true);
create policy ste_insert on public.subject_topics_extra for insert to authenticated with check (public.can_teach_subject(subject));
create policy ste_update on public.subject_topics_extra for update to authenticated using (public.can_teach_subject(subject)) with check (public.can_teach_subject(subject));
create policy ste_delete on public.subject_topics_extra for delete to authenticated using (public.can_teach_subject(subject));
grant select, insert, update, delete on public.subject_topics_extra to authenticated;
grant select on public.subject_topics_extra to service_role;
create index if not exists ste_subject_grade on public.subject_topics_extra (subject, grade);
