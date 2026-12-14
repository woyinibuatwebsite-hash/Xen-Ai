const ALLOWED_MODELS = new Set([
  "bytedance/seedance-2.0",
  "bytedance/seedance-2.0-fast",
  "alibaba/wan-2.2-fast",
  "google/veo-3.1-fast",
  "x-ai/grok-imagine-video"
]);
const DURATIONS = new Set([4, 5, 6, 8, 10]);
const RATIOS = new Set(["16:9", "9:16", "1:1"]);

function jsonError(res, status, message) {
  return res.status(status).json({ error: message });
}

export const config = { maxDuration: 300 };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return jsonError(res, 405, "Method not allowed");
  }

  const apiKey = process.env.POLLINATIONS_API_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!apiKey) return jsonError(res, 500, "POLLINATIONS_API_KEY belum dipasang di Vercel.");
  if (!supabaseUrl || !anonKey) return jsonError(res, 500, "Konfigurasi Supabase belum lengkap.");

  try {
    const accessToken = req.headers.authorization?.replace(/^Bearer\\s+/i, "") || "";
    if (!accessToken) return jsonError(res, 401, "Login diperlukan.");

    const authResponse = await fetch(supabaseUrl.replace(/\\/$/, "") + "/auth/v1/user", {
      headers: { apikey: anonKey, Authorization: "Bearer " + accessToken }
    });
    if (!authResponse.ok) return jsonError(res, 401, "Sesi login tidak valid. Silakan login kembali.");

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 1400) return jsonError(res, 400, "Prompt wajib diisi dan maksimal 1.400 karakter.");

    const model = ALLOWED_MODELS.has(body.model) ? body.model : "bytedance/seedance-2.0";
    const duration = Number(body.duration);
    const safeDuration = DURATIONS.has(duration) ? duration : 5;
    const aspectRatio = RATIOS.has(body.aspectRatio) ? body.aspectRatio : "16:9";
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    if (imageUrl && (!/^https:\\/\\//i.test(imageUrl) || imageUrl.length > 1500)) {
      return jsonError(res, 400, "URL gambar harus berupa HTTPS yang valid.");
    }

    const params = new URLSearchParams({
      model,
      duration: String(safeDuration),
      aspectRatio
    });
    if (imageUrl) params.append("image[0]", imageUrl);
    const endpoint = "https://gen.pollinations.ai/video/" + encodeURIComponent(prompt) + "?" + params.toString();
    const providerResponse = await fetch(endpoint, {
      method: "GET",
      headers: { Authorization: "Bearer " + apiKey }
    });

    if (!providerResponse.ok) {
      const errorText = await providerResponse.text().catch(() => "");
      console.error("POLLINATIONS VIDEO ERROR:", providerResponse.status, errorText.slice(0, 1200));
      if (providerResponse.status === 401) return jsonError(res, 502, "API key Pollinations tidak valid.");
      if (providerResponse.status === 402) return jsonError(res, 402, "Saldo atau kredit Pollinations tidak mencukupi.");
      if (providerResponse.status === 429) return jsonError(res, 429, "Terlalu banyak permintaan. Coba lagi sebentar.");
      return jsonError(res, 502, "Pollinations gagal membuat video. Coba model atau prompt lain.");
    }

    const contentType = providerResponse.headers.get("content-type") || "";
    if (!contentType.includes("video/") && !contentType.includes("application/octet-stream")) {
      const textBody = await providerResponse.text().catch(() => "");
      console.error("Unexpected video response:", contentType, textBody.slice(0, 500));
      return jsonError(res, 502, "Provider tidak mengembalikan file video MP4.");
    }

    const videoBuffer = Buffer.from(await providerResponse.arrayBuffer());
    if (!videoBuffer.length || videoBuffer.length > 20 * 1024 * 1024) {
      return jsonError(res, 502, "Ukuran video kosong atau melebihi batas 20 MB.");
    }
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Length", String(videoBuffer.length));
    res.setHeader("Content-Disposition", 'inline; filename="xen-ai-video.mp4"');
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(videoBuffer);
  } catch (error) {
    console.error("VIDEO API ERROR:", error);
    return jsonError(res, 500, "Terjadi kesalahan pada server Video Studio.");
  }
}
