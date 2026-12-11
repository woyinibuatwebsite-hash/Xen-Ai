
export default async function handler(req, res) {
  // Hanya menerima POST
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.BANSOSAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "API key belum diatur di environment variables."
      });
    }

    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Pesan tidak boleh kosong."
      });
    }

    // Kirim permintaan ke Bansos AI
    const response = await fetch(
      "https://api.bansos.ai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "bansos-ai",
          messages: messages
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("BANSOS API ERROR:", data);

      return res.status(response.status).json({
        error: data.error?.message || "API AI mengalami masalah."
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error("SERVER ERROR:", error);

    return res.status(500).json({
      error: "Terjadi kesalahan pada server Xen AI."
    });
  }
}
