export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.BANSOSAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "BANSOSAI_API_KEY belum ditemukan di Vercel."
      });
    }

    const { text, source = "auto", target = "id" } = req.body || {};

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Teks yang akan diterjemahkan masih kosong." });
    }

    if (text.length > 5000) {
      return res.status(400).json({ error: "Teks terlalu panjang. Maksimal 5000 karakter." });
    }

    if (typeof source !== "string" || typeof target !== "string" || !target.trim()) {
      return res.status(400).json({ error: "Bahasa sumber atau tujuan tidak valid." });
    }

    const sourceInstruction = source === "auto"
      ? "Detect the source language automatically."
      : `The source language code is: ${source}.`;

    const messages = [
      {
        role: "system",
        content: [
          "You are a professional translation engine.",
          sourceInstruction,
          `Translate the text into the language identified by this target language code: ${target}.`,
          "Preserve the original meaning, tone, formatting, and names.",
          "Return only the translated text. Do not add explanations, quotation marks, or labels."
        ].join(" ")
      },
      { role: "user", content: text.trim() }
    ];

    const response = await fetch("https://api.bansosai.app/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "deepseek-v4.1-flash",
        messages,
        stream: false
      })
    });

    const raw = await response.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      console.error("Translator API returned invalid JSON:", raw);
      return res.status(502).json({ error: "Respons layanan translator bukan JSON yang valid." });
    }

    if (!response.ok) {
      const message = data.error?.message || data.error || data.message || `API Error ${response.status}`;
      console.error("Translator API error:", response.status, data);
      return res.status(response.status).json({ error: message });
    }

    const translation = data.choices?.[0]?.message?.content?.trim();

    if (!translation) {
      console.error("Translator API response missing translated content:", data);
      return res.status(502).json({ error: "Layanan translator tidak mengirim hasil terjemahan." });
    }

    return res.status(200).json({ translation });
  } catch (error) {
    console.error("XIN TRANSLATOR ERROR:", error);
    return res.status(500).json({
      error: error.message || "Server translator Xen mengalami masalah."
    });
  }
}
