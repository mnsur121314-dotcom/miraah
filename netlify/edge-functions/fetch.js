// /api/fetch?url=  يجلب صفحة HTML من الموقع المراد تحليله (يتجاوز قيود CORS)
import { sameSite, json, safeTarget } from "../shared/miraah.js";
const MAX = 400000;
export default async (req) => {
  if (!sameSite(req)) return json({ error: "forbidden" }, 403);
  const u = safeTarget(new URL(req.url).searchParams.get("url") || "");
  if (!u) return json({ error: "bad_url" }, 400);
  const t0 = Date.now();
  try {
    const r = await fetch(u.href, {
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; MiraahBot/1.0; +site-audit)", "accept": "text/html,application/xhtml+xml" },
    });
    const ms = Date.now() - t0;
    const ct = r.headers.get("content-type") || "";
    let html = "", len = 0;
    if (ct.includes("html") && r.body) {
      const rd = r.body.getReader(); const dec = new TextDecoder(); 
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        len += value.length;
        if (html.length < MAX) html += dec.decode(value, { stream: true });
        else { try { rd.cancel(); } catch {} break; }
      }
      html = html.slice(0, MAX);
    } else { try { r.body && r.body.cancel(); } catch {} }
    const g = (k) => r.headers.get(k) || "";
    const csp = g("content-security-policy");
    return json({
      url: r.url || u.href, status: r.status, ms, ct, html, len,
      headers: { csp: !!csp, hsts: !!g("strict-transport-security"), xcto: !!g("x-content-type-options"), xfo: !!g("x-frame-options") || /frame-ancestors/.test(csp), ref: !!g("referrer-policy") },
    });
  } catch (e) {
    return json({ url: u.href, status: 0, error: String(e && e.name === "TimeoutError" ? "timeout" : (e && e.message) || e) });
  }
};
export const config = { path: "/api/fetch" };
