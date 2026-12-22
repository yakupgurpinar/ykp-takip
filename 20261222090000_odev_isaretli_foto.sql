-- Öğretmenin işaretlediği ödev fotoğrafı (pano). Uygulandı: 2026-12-22
alter table public.homework_status add column if not exists teacher_photo_path text;
-- protect_homework_status: öğrenci teacher_photo_path alanını değiştiremez (fonksiyon güncellendi)
notify pgrst, 'reload schema';
