// /api/psi?url=&strategy=mobile|desktop  يطلب تقرير Google Lighthouse بمفتاح محفوظ على الخادم
import { sameSite, json, safeTarget, keepAlive } from "../shared/miraah.js";
export default async (req) => {
  if (!sameSite(req)) return json({ error: "forbidden" }, 403);
  const sp = new URL(req.url).searchParams;
  const u = safeTarget(sp.get("url") || "");
  if (!u) return json({ error: { message: "bad_url" } }, 400);
  const key = Netlify.env.get("PSI_KEY");
  if (!key) return json({ error: { message: "missing_key", code: "PSI_KEY" } });
  const strategy = sp.get("strategy") === "desktop" ? "desktop" : "mobile";
  const api = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=" + encodeURIComponent(u.href) +
    "&strategy=" + strategy + "&locale=ar&category=performance&category=accessibility&category=seo&category=best-practices&key=" + encodeURIComponent(key);
  return keepAlive(fetch(api, { signal: AbortSignal.timeout(120000) }));
};
export const config = { path: "/api/psi" };
