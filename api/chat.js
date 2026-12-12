
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.BANGUNWEB_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "BANGUNWEB_API_KEY belum disetel di Vercel."
      });
    }

    const { messages } = req.body || {};

    if (!Array.isArray(messages) || !messages.length) {
      return res.status(400).json({
        error: "Pesan kosong atau format tidak valid."
      });
    }

    const response = await fetch(
      "https://router.bangunweb.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "bw-swift",
          messages,
          stream: false,
          max_tokens: 1024
        })
      }
    );

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      console.error("Invalid BangunWeb response:", raw);

      return res.status(502).json({
        error: "Respons BangunWeb bukan JSON valid."
      });
    }

    if (!response.ok) {
      console.error("BangunWeb API error:", response.status, data);

      return res.status(response.status).json({
        error: data.error?.message ||
          data.error ||
          data.message ||
          `API Error ${response.status}`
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
