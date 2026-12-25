-- Giriş yapmamış (anon) kullanıcı yalnızca giriş ve şifre talebi RPC'lerini çağırabilsin.
-- Diğer SECURITY DEFINER yardımcılar yalnızca oturum açmış kullanıcılara açık kalır.
revoke execute on function public.default_school() from anon, public;
revoke execute on function public.get_goal_settings() from anon, public;
revoke execute on function public.is_platform_admin() from anon, public;
revoke execute on function public.my_school() from anon, public;
revoke execute on function public.same_school(text) from anon, public;
revoke execute on function public.school_of_user(text) from anon, public;
revoke execute on function public.set_school_id() from anon, public;
revoke execute on function public.student_in_audience(text, text, text, text, uuid) from anon, public;
grant execute on function public.default_school() to authenticated;
grant execute on function public.get_goal_settings() to authenticated;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.my_school() to authenticated;
grant execute on function public.same_school(text) to authenticated;
grant execute on function public.school_of_user(text) to authenticated;
grant execute on function public.student_in_audience(text, text, text, text, uuid) to authenticated;
-- set_school_id bir tetikleyici fonksiyonudur; doğrudan çağrılmasına gerek yok.
revoke execute on function public.set_school_id() from authenticated;
