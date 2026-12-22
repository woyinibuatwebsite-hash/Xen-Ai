import { guard, request } from "../lib/server.mjs";
export default async function handler(req, res) {
  if (!guard(req, res, "transcribe")) return;
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const GROQ_API_KEY = process.env.GROQ_API_KEY;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    if (!GROQ_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: "Konfigurasi server belum lengkap." });
    }
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const storagePath = String(body.storagePath || "");
    const fileName = String(body.fileName || "audio-file");
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
    if (!token) return res.status(401).json({ error: "Login diperlukan." });
    if (!storagePath || storagePath.includes("..")) return res.status(400).json({ error: "Path file tidak valid." });
    const base = SUPABASE_URL.replace(/\/$/, "");
    const auth = await request(base + "/auth/v1/user", {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
    });
    if (!auth.ok) return res.status(401).json({ error: "Sesi login tidak valid." });
    const user = await auth.json();
    if (!storagePath.startsWith(user.id + "/")) return res.status(403).json({ error: "Akses file ditolak." });
    const encodedPath = storagePath.split("/").map(encodeURIComponent).join("/");
    const fileResponse = await request(base + "/storage/v1/object/authenticated/xen-attachments/" + encodedPath, {
      headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + SUPABASE_SERVICE_ROLE_KEY }
    });
    if (!fileResponse.ok) return res.status(422).json({ error: "File tidak bisa diambil dari penyimpanan." });
    if (Number(fileResponse.headers.get("content-length")) > 25 * 1024 * 1024)
      return res.status(413).json({ error: "Maksimal 25 MB." });
    const blob = await fileResponse.blob();
    if (!/^(audio|video)\//.test(blob.type) && !/\.(wav|mp3|mp4|webm|ogg|m4a|mov|flac)$/i.test(storagePath))
      return res.status(415).json({ error: "Format media tidak sesuai." });
    if (!blob.size || blob.size > 25 * 1024 * 1024) return res.status(413).json({ error: "Audio/video untuk transkripsi harus berukuran maksimal 25 MB." });
    const form = new FormData();
    form.append("file", blob, fileName);
    form.append("model", "whisper-large-v3-turbo");
    form.append("response_format", "json");
    form.append("language", "id");
    const transcription = await request("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST", headers: { Authorization: "Bearer " + GROQ_API_KEY }, body: form
    });
    const raw = await transcription.text();
    let result;
    try { result = JSON.parse(raw); } catch { result = {}; }
    if (!transcription.ok) {
      console.warn("Upstream request failed", "transcribe");
      return res.status(502).json({ error: "Transkripsi audio gagal." });
    }
    return res.status(200).json({ text: String(result.text || "").slice(0, 30000) });
  } catch (error) {
    console.warn("Upstream request failed", "transcribe");
    return res.status(500).json({ error: "Gagal memproses audio/video." });
  }
}