import { createHash } from "node:crypto";

// Local burst protection. Multiple serverless instances have independent budgets.
const windows = new Map();
const budgets = { conversations: 120, chat: 18, admin: 40, "test-claude": 4, image: 6, video: 4 };
export function guard(req, res, route) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  function reject(code, error) {
    res.status(code).json({ error });
    return false;
  }
  if (req.headers["sec-fetch-site"] === "cross-site") return reject(403, "Asal permintaan tidak sesuai.");
  if (req.method === "POST" || req.method === "PATCH") {
    try {
      if (typeof req.body === "string") req.body = JSON.parse(req.body || "{}");
      req.body ??= {};
      if (typeof req.body !== "object" || Array.isArray(req.body)) throw new Error();
      const max = route === "image" ? 4400000 : route === "conversations" ? 3900000 : 1000000;
      if (Buffer.byteLength(JSON.stringify(req.body)) > max)
        return reject(413, "Data terlalu besar. Kurangi isi permintaan.");
    } catch {
      return reject(400, "Format data tidak valid.");
    }
  }
  const auth = req.headers.authorization;
  if (!auth) return true; // Every endpoint still verifies the session with Supabase.
  if (typeof auth !== "string" || auth.length > 12000) return reject(401, "Sesi tidak valid.");
  const key = route + createHash("sha256").update(auth).digest("hex");
  const now = Date.now();
  const win = windows.get(key);
  if (!win || win.end <= now) {
    if (windows.size >= 4096) windows.delete(windows.keys().next().value);
    windows.set(key, { end: now + 60000, count: 1 });
  } else if (++win.count > (budgets[route] || 20)) {
    res.setHeader("Retry-After", String(Math.ceil((win.end - now) / 1000)));
    return reject(429, "Permintaan terlalu cepat. Tunggu sebentar lalu coba lagi.");
  }
  return true;
}

export async function request(url, opts = {}) {
  const timeout = String(url).includes("/auth/v1/") ? 10000 : 60000;
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout), ...opts });
  if (String(url).endsWith("/auth/v1/user") && (response.status === 429 || response.status >= 500)) {
    // A temporary Auth failure is not evidence of an expired session.
    await response.body?.cancel().catch(() => {});
    throw new Error("Auth unavailable");
  }
  return response;
}

export function service(path, options = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return request(process.env.SUPABASE_URL.replace(/\/$/, "") + path, {
    signal: AbortSignal.timeout(6000),
    ...options,
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
}

// Never store prompts, email addresses, upstream response bodies, or tokens.
export async function record(kind, fields = {}) {
  try {
    const result = await service("/rest/v1/xen_activity_v5", {
      signal: AbortSignal.timeout(2200),
      method: "POST",
      body: JSON.stringify({ kind, ...fields }),
    });
    if (result.ok) return true;
  } catch {}
  console.warn("Activity unavailable", kind);
  return false;
}

export function validImage(item, base, userId) {
  try {
    const url = new URL(item.url);
    const folder = "/storage/v1/object/sign/xen-attachments/" + userId + "/";
    return (
      url.protocol === "https:" &&
      url.origin === new URL(base).origin &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith(folder) &&
      /^[\w.-]+$/.test(url.pathname.slice(folder.length)) &&
      !!url.searchParams.get("token") &&
      item.size > 0 &&
      item.size <= 20 * 1024 * 1024
    );
  } catch {
    return false;
  }
}
