import { guard, request } from "../lib/server.mjs";
export default async function handler(req, res) {
  if (!guard(req, res, "conversations")) return;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({
      error: "Konfigurasi Supabase belum lengkap",
    });
  }

  const authHeader = req.headers.authorization || "";
  const accessToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!accessToken) {
    return res.status(401).json({ error: "Token tidak ditemukan" });
  }

  try {
    // Verifikasi sesi pengguna
    const authResponse = await request(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!authResponse.ok) {
      return res.status(401).json({
        error: "Sesi login tidak valid",
      });
    }

    const user = await authResponse.json();
    const userId = user.id;
    if (!userId) return res.status(401).json({ error: "Sesi tidak valid." });
    res.setHeader("Cache-Control", "private, no-store");

    const tableURL = `${SUPABASE_URL}/rest/v1/xen_conversations`;

    const headers = {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    };

    const id = req.query?.id;
    const validId = (v) => typeof v === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(v);
    if ((id != null && !validId(id)) || (req.body?.id != null && !validId(req.body.id)))
      return res.status(400).json({ error: "ID percakapan tidak valid." });

    // GET: mengambil daftar atau satu percakapan
    if (req.method === "GET") {
      const url = new URL(tableURL);

      url.searchParams.set("user_id", `eq.${userId}`);
      url.searchParams.set(
        "select",
        id || req.query?.summary !== "1"
          ? "id,title,messages,created_at,updated_at"
          : "id,title,created_at,updated_at",
      );
      url.searchParams.set("order", "updated_at.desc");

      if (id) {
        url.searchParams.set("id", `eq.${id}`);
        url.searchParams.set("limit", "1");
      }

      const response = await request(url, { headers });
      const data = await response.json();

      if (!response.ok) {
        return res.status(500).json({
          error: "Gagal mengambil percakapan",
        });
      }

      return res.status(200).json(id ? data[0] || null : data);
    }

    // POST: membuat atau memperbarui percakapan
    if (req.method === "POST") {
      const body = req.body || {};

      if (!Array.isArray(body.messages) || body.messages.some((m) =>
        !m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string"
      )) {
        return res.status(400).json({
          error: "Format messages tidak valid",
        });
      }

      const messages = body.messages.map((m) => ({
        role: m.role, content: m.content,
        ...(m.files ? {files: true} : {}),
        ...(m.role === "assistant" && typeof m.source?.model === "string" ?
          {source: {model: m.source.model.slice(0, 100), provider: String(m.source.provider || "").slice(0, 30)}} : {}),
      }));
      if (body.id) {
        const url = new URL(tableURL);
        url.searchParams.set("id", `eq.${body.id}`);
        url.searchParams.set("user_id", `eq.${userId}`);

        if (body.version) {
          if (typeof body.version !== "string" || !Number.isFinite(Date.parse(body.version)))
            return res.status(400).json({ error: "Versi percakapan tidak valid." });
          url.searchParams.set("updated_at", "eq." + body.version);
        }
        const response = await request(url, {
          method: "PATCH",
          headers: {
            ...headers,
            Prefer: "return=representation",
          },
          body: JSON.stringify({
            messages,
            updated_at: new Date().toISOString(),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          return res.status(500).json({
            error: "Gagal memperbarui percakapan",
          });
        }

        if (!data[0] && body.version)
          return res.status(409).json({ error: "Obrolan berubah di tab lain. Simpan salinan agar perubahan tetap aman." });
        if (!data[0]) return res.status(404).json({ error: "Obrolan sudah dihapus." });
        return res.status(200).json(data[0]);
      }

      const response = await request(tableURL, {
        method: "POST",
        headers: {
          ...headers,
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          user_id: userId,
          title: String(body.title || "").trim().slice(0, 110) || "Chat Baru",
          messages,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return res.status(500).json({
          error: "Gagal membuat percakapan",
        });
      }

      return res.status(201).json(data[0] || null);
    }

    // PATCH: mengganti judul percakapan
    if (req.method === "PATCH") {
      if (!id) {
        return res.status(400).json({
          error: "ID percakapan wajib diisi",
        });
      }

      const title = String(req.body?.title || "").trim();

      if (!title || title.length > 110) {
        return res.status(400).json({
          error: "Judul harus 1–110 karakter",
        });
      }

      const url = new URL(tableURL);
      url.searchParams.set("id", `eq.${id}`);
      url.searchParams.set("user_id", `eq.${userId}`);

      const response = await request(url, {
        method: "PATCH",
        headers: {
          ...headers,
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          title,
          updated_at: new Date().toISOString(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return res.status(500).json({
          error: "Gagal mengganti judul",
        });
      }

      if (!data[0]) return res.status(404).json({error: "Obrolan tidak ditemukan."});
      return res.status(200).json(data[0]);
    }

    // DELETE: menghapus percakapan
    if (req.method === "DELETE") {
      if (!id) {
        return res.status(400).json({
          error: "ID percakapan wajib diisi",
        });
      }

      const url = new URL(tableURL);
      url.searchParams.set("id", `eq.${id}`);
      url.searchParams.set("user_id", `eq.${userId}`);

      const response = await request(url, {
        method: "DELETE",
        headers: { ...headers, Prefer: "return=representation" },
      });

      if (!response.ok) {

        return res.status(500).json({
          error: "Gagal menghapus percakapan",
        });
      }

      if (!(await response.json()).length) return res.status(404).json({error: "Obrolan tidak ditemukan."});
      return res.status(200).json({
        success: true,
        message: "Percakapan berhasil dihapus",
      });
    }

    return res.status(405).json({
      error: "Method not allowed",
    });
  } catch (error) {
    return res.status(500).json({
      error: "Terjadi kesalahan server",
    });
  }
}
