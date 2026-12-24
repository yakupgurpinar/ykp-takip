// =====================================================================
// LGS & YKS Takip Sistemi — "admin-users" Edge Function
// ---------------------------------------------------------------------
// Tarayıcıda asla bulunmaması gereken "service role" anahtarıyla çalışır ve
// yalnızca giriş yapmış ÖĞRETMEN / SÜPER ADMİN isteklerini kabul eder.
//
// İşlemler (body.action):
//   create_user        → yeni öğrenci veya öğretmen hesabı (yalnızca Süper Admin)
//   reset_password     → öğrenci şifresi (mentör veya Süper Admin) / öğretmen şifresi (Süper Admin)
//   delete_user        → hesabı ve öğrencinin tüm kayıtlarını siler (yalnızca Süper Admin)
//   provision_missing  → hesabı olmayan tüm profillere hesap açar (yalnızca Süper Admin, kendi kurumu)
//   create_school      → yeni kurum + ilk kurum yöneticisi (yalnızca platform yöneticisi)
// Tüm işlemler kurum sınırı içinde kalır; platform yöneticisi tüm kurumlara erişir.
//
// Şifreler hiçbir yerde saklanmaz; yalnızca yanıt olarak bir kez döner.
// Kademeler: ORTA (5–7), LGS (8), LISE (9–11), YKS (12 / mezun); grade = sınıf düzeyi (13 = mezun)
// =====================================================================
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const EMAIL_DOMAIN = Deno.env.get("LOGIN_EMAIL_DOMAIN") ?? "lgs-yks-takip.example";
const MIN_PASSWORD = 6;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// Karışması zor karakterlerle 8 haneli geçici şifre
function generatePassword(len = 8): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

// Kullanıcı adından giriş e-postası (Türkçe karakterler sadeleştirilir)
function usernameToEmail(username: string, suffix = ""): string {
  const map: Record<string, string> = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
  const local = String(username)
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşüâîû]/g, (c) => map[c] ?? c)
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "") || "kullanici";
  return `${local}${suffix}@${EMAIL_DOMAIN}`;
}

type Profile = {
  username: string;
  role: string;
  full_name?: string | null;
  student_no?: string | null;
  branch?: string | null;
  track?: string | null;
  field_type?: string | null;
  mentor_username?: string | null;
  is_super_admin?: boolean | null;
  grade?: number | null;
  auth_id?: string | null;
  login_email?: string | null;
  school_id?: string | null;
  is_platform_admin?: boolean | null;
};

// Auth kullanıcısı oluşturur ve profile bağlar
async function createAuthForProfile(admin: SupabaseClient, profile: Profile, password?: string) {
  const pwd = password && password.length >= MIN_PASSWORD ? password : generatePassword();
  let email = usernameToEmail(profile.username);
  let created = await admin.auth.admin.createUser({
    email,
    password: pwd,
    email_confirm: true,
    user_metadata: { username: profile.username, role: profile.role },
  });
  // E-posta çakışırsa sonuna kısa ek koyup tekrar dene
  if (created.error && /already|registered|exists/i.test(created.error.message)) {
    email = usernameToEmail(profile.username, "-" + generatePassword(4));
    created = await admin.auth.admin.createUser({
      email,
      password: pwd,
      email_confirm: true,
      user_metadata: { username: profile.username, role: profile.role },
    });
  }
  if (created.error || !created.data.user) throw new Error("Hesap oluşturulamadı: " + (created.error?.message ?? "bilinmeyen hata"));

  const { error: linkErr } = await admin
    .from("profiles")
    .update({ auth_id: created.data.user.id, login_email: email })
    .eq("username", profile.username);
  if (linkErr) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    throw new Error("Profil bağlanamadı: " + linkErr.message);
  }
  return { username: profile.username, full_name: profile.full_name ?? "", student_no: profile.student_no ?? "", role: profile.role, password: pwd };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Yalnızca POST desteklenir." }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // --- Çağıranı doğrula ------------------------------------------------
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
  if (userErr || !userData.user) return json({ error: "Oturum geçersiz. Lütfen tekrar giriş yapın." }, 401);

  const { data: me } = await admin.from("profiles").select("*").eq("auth_id", userData.user.id).maybeSingle<Profile>();
  if (!me || me.role !== "teacher") return json({ error: "Bu işlem için öğretmen yetkisi gerekir." }, 403);
  const isSuper = Boolean(me.is_super_admin);
  const isPlatform = Boolean(me.is_platform_admin);
  const sameSchool = (t: Profile | null | undefined) => !!t && (isPlatform || t.school_id === me.school_id);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Geçersiz istek." }, 400);
  }
  const action = String(body.action ?? "");

  try {
    // --- create_user ---------------------------------------------------
    if (action === "create_user") {
      const role = body.role === "teacher" ? "teacher" : "student";
      const username = String(body.username ?? "").trim();
      if (!username) return json({ error: "Kullanıcı adı gerekli." }, 400);
      if (!isSuper) return json({ error: "Hesap açma ve öğrenci kaydı yalnızca Süper Admin tarafından yapılır." }, 403);

      const { data: existing } = await admin.from("profiles").select("*").eq("username", username).maybeSingle<Profile>();
      if (existing && !sameSchool(existing)) return json({ error: "Bu kullanıcı adı başka bir kurumda kullanılıyor. Farklı bir kullanıcı adı seçin." }, 409);
      if (existing?.auth_id) return json({ error: `${username} için zaten bir hesap var. Gerekirse şifresini sıfırlayın.` }, 409);
      if (existing && existing.role !== role) return json({ error: "Bu kullanıcı adı başka bir rolde kullanılıyor." }, 409);

      const schoolId = isPlatform && typeof body.school_id === "string" && body.school_id ? body.school_id : me.school_id;
      const profile: Profile = role === "teacher"
        ? { username, role, full_name: String(body.full_name ?? username), is_super_admin: false, school_id: schoolId }
        : {
          username,
          role,
          full_name: String(body.full_name ?? username),
          student_no: String(body.student_no ?? ""),
          branch: String(body.branch ?? ""),
          track: ["ORTA", "LGS", "LISE", "YKS"].includes(String(body.track)) ? String(body.track) : "LGS",
          field_type: body.track === "YKS" ? (["SAY", "EA", "SOZ"].includes(String(body.field_type)) ? String(body.field_type) : "SAY") : "LGS",
          grade: Number.isInteger(Number(body.grade)) && Number(body.grade) >= 5 && Number(body.grade) <= 13 ? Number(body.grade) : null,
          mentor_username: String(body.mentor_username ?? me.username),
          is_super_admin: false,
          school_id: schoolId,
        };
      const { error: upErr } = await admin.from("profiles").upsert(profile, { onConflict: "username" });
      if (upErr) throw new Error("Profil kaydedilemedi: " + upErr.message);

      const cred = await createAuthForProfile(admin, profile, typeof body.password === "string" ? body.password : undefined);
      return json({ credentials: [cred] });
    }

    // --- reset_password -----------------------------------------------
    if (action === "reset_password") {
      const username = String(body.username ?? "").trim();
      const { data: target } = await admin.from("profiles").select("*").eq("username", username).maybeSingle<Profile>();
      if (!target || !sameSchool(target)) return json({ error: "Kullanıcı bulunamadı." }, 404);

      const isMentor = target.role === "student" && String(target.mentor_username ?? "").toLowerCase() === me.username.toLowerCase();
      if (!(isSuper || isMentor)) return json({ error: "Bu kullanıcının şifresini yalnızca mentörü veya Süper Admin sıfırlayabilir." }, 403);

      // Hesabı hiç yoksa önce oluştur
      if (!target.auth_id) {
        const cred = await createAuthForProfile(admin, target);
        return json({ credentials: [cred] });
      }
      const pwd = typeof body.password === "string" && body.password.length >= MIN_PASSWORD ? body.password : generatePassword();
      const { error } = await admin.auth.admin.updateUserById(target.auth_id, { password: pwd });
      if (error) throw new Error("Şifre güncellenemedi: " + error.message);
      return json({ credentials: [{ username: target.username, full_name: target.full_name ?? "", student_no: target.student_no ?? "", role: target.role, password: pwd }] });
    }

    // --- delete_user ---------------------------------------------------
    if (action === "delete_user") {
      if (!isSuper) return json({ error: "Silme yetkisi yalnızca Süper Admin'dedir." }, 403);
      const username = String(body.username ?? "").trim();
      if (username === me.username) return json({ error: "Kendi hesabınızı silemezsiniz." }, 400);
      const { data: target } = await admin.from("profiles").select("*").eq("username", username).maybeSingle<Profile>();
      if (!target) return json({ ok: true });
      if (!sameSchool(target)) return json({ error: "Kullanıcı bulunamadı." }, 404);
      if (target.role === "student") {
        await admin.from("daily_logs").delete().eq("student_username", username);
        await admin.from("exam_results").delete().eq("student_username", username);
        await admin.from("student_coaching").delete().eq("student_username", username);
      }
      await admin.from("profiles").delete().eq("username", username);
      if (target.auth_id) await admin.auth.admin.deleteUser(target.auth_id);
      return json({ ok: true });
    }

    // --- provision_missing --------------------------------------------
    if (action === "provision_missing") {
      if (!isSuper) return json({ error: "Bu işlem yalnızca Süper Admin içindir." }, 403);
      let q = admin.from("profiles").select("*").is("auth_id", null);
      if (!isPlatform) q = q.eq("school_id", me.school_id);
      const { data: missing, error } = await q;
      if (error) throw new Error(error.message);
      const credentials = [];
      const failures = [];
      for (const p of (missing ?? []) as Profile[]) {
        try {
          credentials.push(await createAuthForProfile(admin, p));
        } catch (e) {
          failures.push({ username: p.username, error: (e as Error).message });
        }
      }
      return json({ credentials, failures });
    }

    // --- create_school --------------------------------------------------
    if (action === "create_school") {
      if (!isPlatform) return json({ error: "Kurum ekleme yalnızca platform yöneticisine açıktır." }, 403);
      const name = String(body.name ?? "").trim();
      const slug = String(body.slug ?? "").trim().toLowerCase();
      const adminUser = String(body.admin_username ?? "").trim();
      const adminName = String(body.admin_full_name ?? adminUser).trim();
      if (name.length < 2 || name.length > 120) return json({ error: "Kurum adı 2–120 karakter olmalı." }, 400);
      if (!/^[a-z0-9-]{2,40}$/.test(slug)) return json({ error: "Kurum kodu küçük harf, rakam ve tire içermeli (2–40)." }, 400);
      if (!/^[A-Za-z0-9._-]{3,40}$/.test(adminUser)) return json({ error: "Yönetici kullanıcı adı 3–40 karakter; harf, rakam, . _ - olmalı." }, 400);
      const { data: taken } = await admin.from("profiles").select("username").ilike("username", adminUser).maybeSingle();
      if (taken) return json({ error: "Bu yönetici kullanıcı adı zaten kullanılıyor." }, 409);
      const { data: school, error: sErr } = await admin.from("schools").insert({ name, slug }).select().single();
      if (sErr || !school) return json({ error: /duplicate|unique/i.test(sErr?.message ?? "") ? "Bu kurum kodu zaten kullanılıyor." : "Kurum oluşturulamadı: " + (sErr?.message ?? "") }, 409);
      const profile: Profile = { username: adminUser, role: "teacher", full_name: adminName, is_super_admin: true, school_id: school.id };
      const { error: pErr } = await admin.from("profiles").insert(profile);
      if (pErr) { await admin.from("schools").delete().eq("id", school.id); throw new Error("Yönetici profili kaydedilemedi: " + pErr.message); }
      try {
        const cred = await createAuthForProfile(admin, profile);
        return json({ school, credentials: [cred] });
      } catch (e) {
        await admin.from("profiles").delete().eq("username", adminUser);
        await admin.from("schools").delete().eq("id", school.id);
        throw e;
      }
    }

    return json({ error: "Bilinmeyen işlem." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
