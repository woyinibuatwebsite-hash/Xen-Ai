
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const API_KEY = process.env.GROQ_API_KEY;

  if (!API_KEY) {
    return res.status(500).json({
      error: "GROQ_API_KEY belum dipasang di Vercel"
    });
  }

  try {
    const { text, source, target } = req.body || {};

    if (!text || !String(text).trim()) {
      return res.status(400).json({
        error: "Masukkan teks yang ingin diterjemahkan."
      });
    }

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

    const response = await fetch(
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
      console.error("Groq Translator Error:", data);

      return res.status(response.status).json({
        error: data.error?.message || "Groq translation error"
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
    console.error("Xen Translator Error:", error);

    return res.status(500).json({
      error: "Terjadi kesalahan pada Xen Translator."
    });
  }
}
