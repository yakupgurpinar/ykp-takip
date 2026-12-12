// =====================================================================
// Ykp's Takip — "push-send" Edge Function (telefon bildirimi)
// ---------------------------------------------------------------------
//  { action: "key" }   → tarayıcının abone olması için açık (public) VAPID anahtarı
//  { action: "flush" } → push_outbox kuyruğundaki bildirimleri gönderir
//                        (yalnızca veritabanı çağırır: x-push-secret başlığı gerekir)
//  { action: "selftest" } → şifreleme kütüphanesinin çalıştığını sahte bir abonelikle dener
// VAPID anahtarları ilk çağrıda üretilir ve yalnızca sunucunun okuyabildiği
// push_vapid tablosunda saklanır.
// =====================================================================
import webpush from "npm:web-push@3.6.7";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const SITE = "https://yakupgurpinar.github.io/ykp-takip/";

async function getKeys(admin: SupabaseClient) {
  let { data } = await admin.from("push_vapid").select("public_key, private_key").eq("id", 1).maybeSingle();
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    await admin.from("push_vapid").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
    ({ data } = await admin.from("push_vapid").select("public_key, private_key").eq("id", 1).maybeSingle());
  }
  if (!data) throw new Error("VAPID anahtarı oluşturulamadı");
  return data as { public_key: string; private_key: string };
}

async function flush(admin: SupabaseClient) {
  let sent = 0, failed = 0;
  for (let round = 0; round < 5; round++) {
    const { data: rows, error } = await admin.rpc("push_claim", { p_limit: 200 });
    if (error) throw new Error(error.message);
    if (!rows?.length) break;
    for (let i = 0; i < rows.length; i += 20) {
      const chunk = rows.slice(i, i + 20);
      await Promise.all(chunk.map(async (r: any) => {
        if (!r.endpoint) {
          await admin.rpc("push_done", { p_id: r.id, p_ok: false, p_gone: true, p_error: "cihaz yok" });
          failed++; return;
        }
        try {
          await webpush.sendNotification(
            { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
            JSON.stringify({ title: r.title, body: r.body, url: SITE, tag: "ot-" + r.id }),
            { TTL: 24 * 3600, urgency: "normal" },
          );
          await admin.rpc("push_done", { p_id: r.id, p_ok: true, p_gone: false, p_error: null });
          sent++;
        } catch (e: any) {
          const code = Number(e?.statusCode) || 0;
          await admin.rpc("push_done", { p_id: r.id, p_ok: false, p_gone: code === 404 || code === 410, p_error: `${code} ${String(e?.body || e?.message || e).slice(0, 200)}` });
          failed++;
        }
      }));
    }
  }
  return { sent, failed };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Yalnızca POST" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const body = await req.json().catch(() => ({}));
  try {
    const keys = await getKeys(admin);
    if (body.action === "key") return json({ publicKey: keys.public_key });
    webpush.setVapidDetails(SITE, keys.public_key, keys.private_key);

    if (body.action === "selftest") {
      // Sahte bir tarayıcı aboneliği üret ve şifreli isteği hazırla (ağa gönderilmez)
      const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
      const raw = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
      const b64u = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const auth = crypto.getRandomValues(new Uint8Array(16));
      const det = webpush.generateRequestDetails(
        { endpoint: "https://fcm.googleapis.com/fcm/send/selftest", keys: { p256dh: b64u(raw), auth: b64u(auth) } },
        JSON.stringify({ title: "test", body: "test" }),
      );
      return json({ ok: true, headers: Object.keys(det.headers), bodyBytes: det.body?.length || 0, method: det.method });
    }

    const { data: secret } = await admin.rpc("push_internal_secret");
    if (!secret || req.headers.get("x-push-secret") !== secret) return json({ error: "yetkisiz" }, 403);
    if (body.action === "flush") return json({ ok: true, ...(await flush(admin)) });
    return json({ error: "Bilinmeyen işlem" }, 400);
  } catch (e: any) {
    console.error("push-send", e);
    return json({ error: String(e?.message || e) }, 500);
  }
});
