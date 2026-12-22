import { guard, request } from "../lib/server.mjs";
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

const IMAGE_SIZES = {
  "1:1": "1024x1024",
  "16:9": "1536x1024",
  "9:16": "1024x1536",
  "4:5": "1024x1280",
  "3:2": "1536x1024"
};

function jsonError(res, status, message) {
  return res.status(status).json({ error: message });
}

export default async function handler(req, res) {
  if (!guard(req, res, "image")) return;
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
    const accessToken = req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
    if (!accessToken) return jsonError(res, 401, "Login diperlukan.");

    const authResponse = await request(supabaseUrl.replace(/\/$/, "") + "/auth/v1/user", {
      headers: { apikey: anonKey, Authorization: "Bearer " + accessToken }
    });
    if (!authResponse.ok) return jsonError(res, 401, "Sesi login tidak valid. Silakan login kembali.");

    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const style = typeof body.style === "string" ? body.style.slice(0, 80) : "Photorealistic";
    const ratios = new Set(["1:1", "16:9", "9:16", "4:5", "3:2"]);
    const aspectRatio = ratios.has(body.aspectRatio) ? body.aspectRatio : "1:1";
    if (!prompt || prompt.length > 1800) {
      return jsonError(res, 400, "Prompt wajib diisi dan maksimal 1.800 karakter.");
    }

    const model = process.env.POLLINATIONS_IMAGE_MODEL || "black-forest-labs/flux.1-schnell";
    const size = IMAGE_SIZES[aspectRatio] || "1024x1024";
    const finalPrompt = "Create one high-quality image. Visual style: " + style +
      ". Requested aspect ratio: " + aspectRatio + ". User prompt: " + prompt;

    let endpoint = "https://gen.pollinations.ai/v1/images/generations";
    let requestOptions;

    if (body.image) {
      if (typeof body.image !== "string" || body.image.length > 4_300_000) {
        return jsonError(res, 400, "Gambar referensi terlalu besar. Maksimal 3 MB.");
      }
      const match = body.image.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match || !ALLOWED_MIME_TYPES.has(match[1])) {
        return jsonError(res, 400, "Format gambar harus PNG, JPG, atau WEBP.");
      }

      // Kontext is used for image-to-image editing; ordinary prompts use the faster Flux model.
      const editModel = process.env.POLLINATIONS_EDIT_MODEL || "black-forest-labs/flux.1-kontext-pro";
      const buffer = Buffer.from(match[2], "base64");
      const mime = buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "image/png"
        : buffer.subarray(0, 3).toString("hex") === "ffd8ff" ? "image/jpeg"
        : buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP" ? "image/webp" : "";
      if (mime !== match[1] || buffer.length > 3 * 1024 * 1024 || buffer.length < 24)
        return jsonError(res, 400, "Isi gambar rusak atau format tidak cocok.");
      const form = new FormData();
      form.append("model", editModel);
      form.append("prompt", "Edit or transform the supplied reference image. Keep relevant subject identity and composition unless asked otherwise. Visual style: " +
        style + ". Requested aspect ratio: " + aspectRatio + ". User request: " + prompt);
      form.append("size", size);
      form.append("response_format", "b64_json");
      form.append("image", new Blob([buffer], { type: match[1] }), "reference." + (match[1] === "image/jpeg" ? "jpg" : match[1].split("/")[1]));
      endpoint = "https://gen.pollinations.ai/v1/images/edits";
      requestOptions = {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey },
        body: form
      };
    } else {
      requestOptions = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + apiKey
        },
        body: JSON.stringify({
          model,
          prompt: finalPrompt,
          size,
          response_format: "b64_json"
        })
      };
    }

    const providerResponse = await request(endpoint, requestOptions);
    const payload = await providerResponse.json().catch(() => ({}));

    if (!providerResponse.ok) {
      console.warn("Upstream request failed", "image");
      if (providerResponse.status === 401) {
        return jsonError(res, 502, "API key Pollinations tidak valid. Periksa POLLINATIONS_API_KEY di Vercel.");
      }
      if (providerResponse.status === 402) {
        return jsonError(res, 402, "Saldo atau batas penggunaan Pollinations tidak mencukupi.");
      }
      if (providerResponse.status === 429) {
        return jsonError(res, 429, "Permintaan terlalu banyak. Coba lagi sebentar.");
      }
      return jsonError(res, 502, "Pollinations gagal membuat gambar. Periksa model dan konfigurasi API.");
    }

    const imageData = payload.data?.[0]?.b64_json;
    if (imageData) {
      const mimeType = payload.data[0].mime_type || "image/png";
      return res.status(200).json({
        image: "data:" + mimeType + ";base64," + imageData,
        model: payload.model || (body.image ? (process.env.POLLINATIONS_EDIT_MODEL || "black-forest-labs/flux.1-kontext-pro") : model)
      });
    }

    const imageUrl = payload.data?.[0]?.url;
    if (imageUrl && /^https:\/\//i.test(imageUrl)) {
      const source = new URL(imageUrl);
      if (!/(^|\.)pollinations\.ai$/i.test(source.hostname) || source.port || source.username || source.password)
        return jsonError(res, 502, "Sumber gambar belum didukung.");
      const imageResponse = await request(source, { redirect: "error" });
      if (!imageResponse.ok) return jsonError(res, 502, "Gambar berhasil dibuat tetapi gagal diambil dari penyimpanan.");
      const contentType = imageResponse.headers.get("content-type") || "image/png";
      const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
      return res.status(200).json({
        image: "data:" + contentType + ";base64," + imageBuffer.toString("base64"),
        model: payload.model || model
      });
    }

    return jsonError(res, 502, "Pollinations tidak mengembalikan data gambar. Coba prompt lain.");
  } catch (error) {
    console.warn("Upstream request failed", "image");
    return jsonError(res, 500, "Terjadi kesalahan pada server Image Studio.");
  }
}
