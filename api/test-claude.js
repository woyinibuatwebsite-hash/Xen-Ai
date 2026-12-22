import { guard, request } from "../lib/server.mjs";
export default async function handler(req, res) {
  if (!guard(req, res, "test-claude")) return;
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const TOKENMURAH_API_KEY = process.env.TOKENMURAH_API_KEY;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

  if (!TOKENMURAH_API_KEY) return res.status(503).json({ error: "TOKENMURAH_API_KEY belum dipasang di Vercel." });
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return res.status(500).json({ error: "Konfigurasi Supabase belum lengkap." });

  const accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
  if (!accessToken) return res.status(401).json({ error: "Login diperlukan." });

  try {
    const authResponse = await request(SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + accessToken }
    });
    if (!authResponse.ok) return res.status(401).json({ error: "Sesi login tidak valid. Silakan login kembali." });

    const authenticatedUser = await authResponse.json();
    const allowedEmail = process.env.XIN_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    if (!allowedEmail || !authenticatedUser.email_confirmed_at || String(authenticatedUser.email || "").toLowerCase() !== allowedEmail) {
      return res.status(403).json({ error: "Fitur TEST CLAUDE hanya tersedia untuk akun pemilik." });
    }

    const response = await request("https://tokenmurah.net/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + TOKENMURAH_API_KEY
      },
      body: JSON.stringify({
        model: process.env.CLAUDE_FALLBACK_MODEL || "claude-opus-5.5",
        messages: [
          { role: "system", content: "You are a model connectivity tester. Reply briefly in Indonesian." },
          { role: "user", content: "Balas persis: TES CLAUDE BERHASIL. Tambahkan satu kalimat singkat bahwa koneksi Claude aktif." }
        ],
        temperature: 0,
        max_tokens: 80,
        stream: false
      }),
      signal: AbortSignal.timeout(30000)
    });

    const raw = await response.text();
    let data = {};
    try { data = JSON.parse(raw); } catch {}

    if (!response.ok) {
      console.warn("Upstream request failed", "test-claude");
      return res.status(502).json({
        error: "Tes Claude gagal.",
        detail: ("TokenMurah mengembalikan HTTP " + response.status + ".")
      });
    }

    const reply = data.choices?.[0]?.message?.content;
    if (!reply) return res.status(502).json({ error: "Claude tidak mengembalikan teks jawaban." });

    return res.status(200).json({
      reply,
      _xenProvider: { provider: "tokenmurah", model: process.env.CLAUDE_FALLBACK_MODEL || "claude-opus-5.5" }
    });
  } catch (error) {
    console.warn("Upstream request failed", "test-claude");
    return res.status(502).json({
      error: "Tidak bisa menghubungi Claude melalui TokenMurah.",
      detail: error.name === "TimeoutError" ? "Koneksi timeout." : "Koneksi gagal."
    });
  }
}
