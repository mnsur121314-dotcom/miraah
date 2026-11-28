// /api/ai?m=0[&model=...]  يمرر طلب التحليل إلى Gemini بمفتاح محفوظ على الخادم
// يكتشف النماذج المتاحة من Google تلقائيًا ويختار أحدثها، حتى لا يتعطل عند تغيّر أسماء النماذج
import { sameSite, json, keepAlive } from "../shared/miraah.js";

let cache = null;
const ver = (n) => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
const unstable = (n) => /preview|exp|latest/.test(n);
async function discover(key) {
  if (cache && Date.now() - cache.t < 3600_000) return cache.list;
  let list = [];
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000", { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    list = (j.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name || "").replace(/^models\//, ""))
      .filter((n) => /^gemini-/.test(n) && /flash|pro/.test(n) && !/lite|image|tts|audio|live|embed|vision|learnlm|nano|robotics|computer|search|thinking/.test(n));
    list.sort((a, b) => (b.includes("flash") - a.includes("flash")) || (ver(b) - ver(a)) || (unstable(a) - unstable(b)) || (a.length - b.length));
  } catch {}
  cache = { t: Date.now(), list };
  return list;
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: { message: "method" } }, 405);
  if (!sameSite(req)) return json({ error: { message: "forbidden" } }, 403);
  const key = Netlify.env.get("GEMINI_KEY");
  if (!key) return json({ error: { message: "missing_key", code: "GEMINI_KEY" } });
  const body = await req.arrayBuffer();
  if (body.byteLength > 15_000_000) return json({ error: { message: "too_large" } });
  const sp = new URL(req.url).searchParams;
  const asked = sp.get("model") || "";
  let model;
  if (/^gemini-[\w.-]{1,60}$/.test(asked)) model = asked;
  else {
    const fixed = Netlify.env.get("GEMINI_MODEL");
    const found = await discover(key);
    const chain = [...new Set([fixed, ...found.slice(0, 3), "gemini-flash-latest"].filter(Boolean))];
    const m = Math.max(0, parseInt(sp.get("m") || "0", 10) || 0);
    if (m >= chain.length) return json({ error: { message: "no_model", code: "NO_MODEL", models: found.slice(0, 5) } });
    model = chain[m];
  }
  const api = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  return keepAlive(fetch(api, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body,
    signal: AbortSignal.timeout(240000),
  }));
};
export const config = { path: "/api/ai" };
