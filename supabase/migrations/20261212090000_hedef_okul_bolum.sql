-- =====================================================================
-- Hedef okul / üniversite bölümü takibi
-- =====================================================================
create table if not exists public.target_programs (
  id          uuid primary key default gen_random_uuid(),
  track       text not null check (track in ('LGS', 'YKS')),
  name        text not null,
  city        text not null default '',
  score_type  text not null check (score_type in ('LGS', 'TYT', 'SAY', 'EA', 'SOZ')),
  base_score  numeric(6,3) not null check (base_score between 100 and 560),
  percentile  numeric(6,3),
  year        int,
  quota       int,
  note        text not null default '',
  created_by  text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists target_programs_track on public.target_programs (track, score_type);
alter table public.target_programs enable row level security;
create policy tp_select on public.target_programs for select to authenticated using (true);
create policy tp_insert on public.target_programs for insert to authenticated with check (public.is_super_admin());
create policy tp_update on public.target_programs for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy tp_delete on public.target_programs for delete to authenticated using (public.is_super_admin());
grant select, insert, update, delete on public.target_programs to authenticated;

create table if not exists public.student_targets (
  student_username text primary key,
  program_ids      uuid[] not null default '{}',
  diploma          numeric(5,2) check (diploma is null or diploma between 50 and 100),
  updated_at       timestamptz not null default now()
);
alter table public.student_targets enable row level security;
create policy st_select on public.student_targets for select to authenticated using (
  student_username = public.my_username() or public.is_teacher());
create policy st_insert on public.student_targets for insert to authenticated with check (
  (student_username = public.my_username() and public.my_role() = 'student') or public.can_manage_student(student_username));
create policy st_update on public.student_targets for update to authenticated using (
  (student_username = public.my_username() and public.my_role() = 'student') or public.can_manage_student(student_username))
  with check (cardinality(program_ids) <= 3);
grant select, insert, update on public.student_targets to authenticated;
alter table public.student_targets add constraint student_targets_max3 check (cardinality(program_ids) <= 3);

do $$ begin
  begin alter publication supabase_realtime add table public.target_programs; exception when others then null; end;
  begin alter publication supabase_realtime add table public.student_targets; exception when others then null; end;
end $$;
