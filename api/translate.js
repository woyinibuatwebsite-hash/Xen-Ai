
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.BANSOSAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "BANSOSAI_API_KEY belum ditemukan di Vercel."
      });
    }

    const { text, source, target } = req.body || {};

    if (!text || !source || !target) {
      return res.status(400).json({
        error: "Teks atau bahasa belum lengkap."
      });
    }

    const response = await fetch(
      "https://api.bansosai.app/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "deepseek-v4.1-flash",
          messages: [
            {
              role: "system",
              content: `You are XIN TRANSLATOR.
Translate the user's text accurately.
Preserve the original meaning, names, numbers, and formatting.
Use natural language.
Do not explain or add introductions.
Return only the translated text.`
            },
            {
              role: "user",
              content: `Translate from ${source} to ${target}:\n\n${text}`
            }
          ],
          stream: false
        })
      }
    );

    const raw = await response.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error("Respons API bukan JSON valid.");
    }

    if (!response.ok) {
      return res.status(response.status).json({
        error:
          data.error?.message ||
          data.error ||
          data.message ||
          `API Error ${response.status}`
      });
    }

    const translation =
      data.choices?.[0]?.message?.content?.trim();

    if (!translation) {
      return res.status(502).json({
        error: "Hasil terjemahan kosong."
      });
    }

    return res.status(200).json({
      translation
    });

  } catch (error) {
    console.error("XIN TRANSLATE ERROR:", error);

    return res.status(500).json({
      error: error.message || "Translator mengalami masalah."
    });
  }
}
