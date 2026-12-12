-- Uygulamanın yeni adı: Ykp's Takip — yeni adres https://yakupgurpinar.github.io/ykp-takip/
-- Aylık karne bağlantısı ve telefon bildirimi varsayılan başlığı güncellendi.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.monthly_parent_message(text,date)'::regprocedure);
  d := replace(d, 'yakupgurpinar.github.io/lgs-ogrenci-takip/', 'yakupgurpinar.github.io/ykp-takip/');
  execute d;
  d := pg_get_functiondef('public.telegram_send(bigint,text)'::regprocedure);
  d := replace(d, '''Öğrenci Takip''', '''Ykp''''s Takip''');
  execute d;
end $$;
