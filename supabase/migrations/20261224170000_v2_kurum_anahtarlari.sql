-- v2.0 · Aşama a-3: Eski tek-kurum tekillik kurallarını kurum bazlıya çevir
-- (Kurum bazlı benzersiz indeksler zaten var; v92 istemci bunları kullanıyor.)

alter table public.branches drop constraint if exists branches_pkey;
alter table public.branches add constraint branches_pkey primary key using index branches_school_name_uq;

alter table public.class_teachers drop constraint if exists class_teachers_pkey;
alter table public.class_teachers add constraint class_teachers_pkey primary key using index class_teachers_school_uq;

alter table public.curriculum_progress drop constraint if exists curriculum_progress_branch_subject_topic_key;
alter table public.subject_topics_extra drop constraint if exists subject_topics_extra_subject_grade_name_key;

-- "En az bir Süper Admin kalmalı" kuralı her kurum için ayrı
create or replace function public.guard_super_admin_change() returns trigger language plpgsql security definer set search_path = public as $function$
begin
  if coalesce(new.is_super_admin, false) and new.role <> 'teacher' then
    raise exception 'Yalnızca öğretmen hesapları admin yapılabilir.';
  end if;
  if tg_op = 'UPDATE' and coalesce(old.is_super_admin, false) and not coalesce(new.is_super_admin, false) then
    if old.auth_id is not null and old.auth_id = auth.uid() then
      raise exception 'Kendi admin yetkinizi kaldıramazsınız.';
    end if;
    if not exists (select 1 from public.profiles where is_super_admin and role = 'teacher' and username <> old.username and school_id = old.school_id) then
      raise exception 'Kurumda en az bir Süper Admin kalmalıdır.';
    end if;
  end if;
  return new;
end $function$;

select 'tamam' as sonuc,
  (select pg_get_constraintdef(oid) from pg_constraint where conname = 'branches_pkey') as subeler,
  (select pg_get_constraintdef(oid) from pg_constraint where conname = 'class_teachers_pkey') as sinif_ogretmenleri;

-- İç yardımcı fonksiyonlar dışarıdan çağrılamasın
revoke execute on function public.school_of_user(text), public.default_school(), public.set_school_id(), public.same_school(text), public.student_in_audience(text,text,text,text,uuid) from public, anon, authenticated;
revoke execute on function public.platform_school_stats(), public.my_school(), public.is_platform_admin() from public, anon;
grant execute on function public.platform_school_stats(), public.my_school(), public.is_platform_admin() to authenticated;
