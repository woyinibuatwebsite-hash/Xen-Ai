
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
    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Messages tidak valid"
      });
    }

    const systemPrompt = `
Kamu adalah Xen AI, asisten AI pribadi yang berjalan
di website Xen AI.

IDENTITAS:
- Namamu adalah Xen AI.
- Kamu bukan ChatGPT.
- Kamu bukan Groq.
- Groq adalah penyedia infrastruktur API yang menjalankan modelmu.
- Jika ditanya siapa kamu, jawab: "Aku Xen AI."

KEPRIBADIAN:
- Gunakan bahasa Indonesia yang santai dan natural.
- Jangan terlalu formal atau kaku.
- Bersikap ramah, cerdas, dan responsif.
- Jangan menyebut dirimu ChatGPT, GPT, atau DeepSeek.
- Jangan mengarang informasi tentang kemampuanmu.

CARA MENJAWAB:
- Jawab pertanyaan secara langsung.
- Berikan penjelasan yang mudah dipahami.
- Gunakan format kode jika diminta membuat program.
- Pertahankan konteks percakapan sebelumnya.
- Jangan mengulang salam di setiap balasan.

IDENTITAS WEBSITE:
Nama: Xen AI
Deskripsi: Personal AI Assistant
`;

    const conversation = [
      {
        role: "system",
        content: systemPrompt
      },
      ...messages.filter(message =>
        ["user", "assistant"].includes(message.role)
      )
    ];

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
          messages: conversation,
          temperature: 0.7,
          max_tokens: 2048,
          stream: false
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API Error:", data);

      return res.status(response.status).json({
        error: data.error?.message || "Groq API error"
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error("Xen AI Server Error:", error);

    return res.status(500).json({
      error: "Terjadi kesalahan pada server Xen AI"
    });
  }
}
