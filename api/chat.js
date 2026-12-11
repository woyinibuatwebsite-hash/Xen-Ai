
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

    const { messages } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Pesan kosong atau format tidak valid."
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
          messages,
          stream: false
        })
      }
    );

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error("Respons API bukan JSON yang valid.");
    }

    if (!response.ok) {
      const message =
        data.error?.message ||
        data.error ||
        data.message ||
        `API Error ${response.status}`;

      return res.status(response.status).json({
        error: message
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error("XEN API ERROR:", error);

    return res.status(500).json({
      error: error.message || "Server Xen mengalami masalah."
    });
  }
}
