// أدوات مشتركة لدوال مِرآة
export function sameSite(req) {
  const host = new URL(req.url).host;
  const o = req.headers.get("origin") || req.headers.get("referer") || "";
  try { return new URL(o).host === host; } catch { return false; }
}
export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
export function safeTarget(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".")) return null;
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h.startsWith("[")) return null;
  return u;
}
// يُبقي الاتصال حيًا بإرسال مسافات حتى يصل رد الخدمة الخارجية، ثم يمرر الرد كما هو
export function keepAlive(upstreamPromise) {
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      c.enqueue(enc.encode(" "));
      const t = setInterval(() => { try { c.enqueue(enc.encode(" ")); } catch {} }, 4000);
      try {
        const r = await upstreamPromise;
        clearInterval(t);
        if (!r.body) { c.enqueue(enc.encode(JSON.stringify({ error: { message: "empty", code: r.status } }))); }
        else {
          const rd = r.body.getReader();
          for (;;) { const { done, value } = await rd.read(); if (done) break; c.enqueue(value); }
        }
      } catch (e) {
        clearInterval(t);
        c.enqueue(enc.encode(JSON.stringify({ error: { message: String(e && e.message || e) } })));
      }
      c.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
