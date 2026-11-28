// /api/ai?m=0  يمرر طلب التحليل إلى Gemini بمفتاح محفوظ على الخادم
// m: رقم النموذج في قائمة البدائل، لتجربة نموذج آخر إن رُفض الأول
import { sameSite, json, keepAlive } from "../shared/miraah.js";
export default async (req) => {
  if (req.method !== "POST") return json({ error: { message: "method" } }, 405);
  if (!sameSite(req)) return json({ error: { message: "forbidden" } }, 403);
  const key = Netlify.env.get("GEMINI_KEY");
  if (!key) return json({ error: { message: "missing_key", code: "GEMINI_KEY" } });
  const body = await req.arrayBuffer();
  if (body.byteLength > 15_000_000) return json({ error: { message: "too_large" } });
  const models = [Netlify.env.get("GEMINI_MODEL") || "gemini-2.5-flash", "gemini-flash-latest", "gemini-2.0-flash"];
  const m = Math.max(0, Math.min(models.length - 1, parseInt(new URL(req.url).searchParams.get("m") || "0", 10) || 0));
  const api = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(models[m]) + ":generateContent";
  return keepAlive(fetch(api, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body,
    signal: AbortSignal.timeout(240000),
  }));
};
export const config = { path: "/api/ai" };
