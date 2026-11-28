// /api/ai  يمرر طلب التحليل إلى Gemini بمفتاح محفوظ على الخادم
import { sameSite, json, keepAlive } from "../shared/miraah.js";
export default async (req) => {
  if (req.method !== "POST") return json({ error: { message: "method" } }, 405);
  if (!sameSite(req)) return json({ error: { message: "forbidden" } }, 403);
  const key = Netlify.env.get("GEMINI_KEY");
  if (!key) return json({ error: { message: "missing_key", code: "GEMINI_KEY" } });
  const len = +(req.headers.get("content-length") || 0);
  if (len > 8_000_000) return json({ error: { message: "too_large" } }, 413);
  const model = Netlify.env.get("GEMINI_MODEL") || "gemini-2.5-flash";
  const api = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  return keepAlive(fetch(api, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: req.body,
    signal: AbortSignal.timeout(180000),
  }));
};
export const config = { path: "/api/ai" };
