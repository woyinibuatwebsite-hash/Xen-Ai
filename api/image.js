const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY belum dipasang di Vercel." });
  if (!supabaseUrl || !anonKey) return res.status(500).json({ error: "Konfigurasi Supabase belum lengkap." });

  try {
    const accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
    if (!accessToken) return res.status(401).json({ error: "Login diperlukan." });

    const authResponse = await fetch(supabaseUrl.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { apikey: anonKey, Authorization: "Bearer " + accessToken }
    });
    if (!authResponse.ok) return res.status(401).json({ error: "Sesi login tidak valid. Silakan login kembali." });

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const style = typeof body.style === "string" ? body.style.slice(0, 80) : "Photorealistic";
    const ratios = new Set(["1:1", "16:9", "9:16", "4:5", "3:2"]);
    const aspectRatio = ratios.has(body.aspectRatio) ? body.aspectRatio : "1:1";
    if (!prompt || prompt.length > 1800) return res.status(400).json({ error: "Prompt wajib diisi dan maksimal 1.800 karakter." });

    const parts = [{ text: "Create one high-quality image. Visual style: " + style + ". Aspect ratio: " + aspectRatio + ". User prompt: " + prompt }];
    if (body.image) {
      if (typeof body.image !== "string" || body.image.length > 4_300_000) {
        return res.status(400).json({ error: "Gambar referensi terlalu besar. Maksimal 3 MB." });
      }
      const match = body.image.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match || !ALLOWED_MIME_TYPES.has(match[1])) return res.status(400).json({ error: "Format gambar harus PNG, JPG, atau WEBP." });
      parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
      parts[0].text = "Edit or transform the supplied reference image according to this request. Keep relevant subject identity and composition unless asked otherwise. Visual style: " + style + ". Aspect ratio: " + aspectRatio + ". User request: " + prompt;
    }

    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-3";
    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { responseModalities: ["IMAGE"] }
        })
      }
    );
    const payload = await geminiResponse.json().catch(() => ({}));
    if (!geminiResponse.ok) {
      const providerMessage = payload.error?.message || "Gemini Image API request failed.";
      console.error("GEMINI IMAGE ERROR:", geminiResponse.status, providerMessage);
      return res.status(geminiResponse.status === 429 ? 429 : 502).json({
        error: geminiResponse.status === 429
          ? "Kuota image generation sedang penuh. Coba lagi nanti."
          : "Gemini gagal membuat gambar. Periksa akses model dan konfigurasi API key."
      });
    }

    const responseParts = payload.candidates?.[0]?.content?.parts || [];
    const generated = responseParts.find(part => part.inlineData?.data && part.inlineData?.mimeType);
    if (!generated) return res.status(502).json({ error: "Gemini tidak mengembalikan gambar. Coba prompt lain." });

    return res.status(200).json({
      image: "data:" + generated.inlineData.mimeType + ";base64," + generated.inlineData.data,
      model
    });
  } catch (error) {
    console.error("IMAGE API ERROR:", error);
    return res.status(500).json({ error: "Terjadi kesalahan pada server Image Studio." });
  }
}
