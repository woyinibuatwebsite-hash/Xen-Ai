import { guard, request } from "../lib/server.mjs";

export default async function handler(req, res) {
  if (!guard(req, res, "translate")) return;
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const API_KEY = process.env.GROQ_API_KEY;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

  if (!API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({
      error: "Konfigurasi server belum lengkap."
    });
  }

  try {
    const accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
    if (!accessToken) return res.status(401).json({ error: "Login diperlukan untuk menggunakan Translator." });
    const authResponse = await request(SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + accessToken }
    });
    if (!authResponse.ok) return res.status(401).json({ error: "Sesi login tidak valid. Silakan login kembali." });

    const { text, source, target } = req.body || {};

    if (typeof text !== "string" || typeof source !== "string" || typeof target !== "string" || source.length > 80 || target.length > 80) return res.status(400).json({ error: "Format teks atau bahasa tidak sesuai." });
    if (!text || !String(text).trim()) {
      return res.status(400).json({
        error: "Masukkan teks yang ingin diterjemahkan."
      });
    }

    if (String(text).length > 5000) return res.status(400).json({ error: "Teks maksimal 5.000 karakter." });

    if (!source || !target) {
      return res.status(400).json({
        error: "Bahasa sumber dan tujuan harus dipilih."
      });
    }

    if (source === target) {
      return res.status(200).json({
        translation: String(text)
      });
    }

    const prompt = `
Kamu adalah Xen Translator, mesin penerjemah multibahasa.

Tugas:
Terjemahkan teks berikut secara akurat dan natural.

Bahasa sumber: ${
  source === "auto" ? "Deteksi otomatis" : source
}

Bahasa tujuan: ${target}

Aturan:
- Pertahankan makna asli.
- Gunakan tata bahasa yang benar.
- Jangan menjelaskan hasil terjemahan.
- Jangan menambahkan komentar.
- Pertahankan format paragraf.
- Jangan mengubah nama orang, merek, atau istilah khusus tanpa alasan.

Teks:
${String(text)}
`;

    const response = await request(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [
            {
              role: "system",
              content: "Kamu adalah Xen Translator. Berikan hanya hasil terjemahan."
            },
            {
              role: "user",
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 2048,
          stream: false
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.warn("Upstream request failed", "translate");

      return res.status(response.status).json({
        error: "Groq translation error"
      });
    }

    const translation =
      data.choices?.[0]?.message?.content?.trim();

    if (!translation) {
      return res.status(502).json({
        error: "Groq tidak memberikan hasil terjemahan."
      });
    }

    return res.status(200).json({
      translation
    });

  } catch (error) {
    console.warn("Upstream request failed", "translate");

    return res.status(500).json({
      error: "Terjadi kesalahan pada Xen Translator."
    });
  }
}
