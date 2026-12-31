
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "AI configuration missing"
      });
    }

    const { message, history = [] } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 4000
    ) {
      return res.status(400).json({
        error: "Pesan tidak valid."
      });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-10).filter(item =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        ).map(item => ({
          role: item.role,
          content: item.content.slice(0, 2000)
        }))
      : [];

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-6.3-astra",
          instructions:
            "Namamu IRIS (Intelligent Real-time Interactive System). " +
            "Kamu adalah asisten AI pribadi yang cerdas, ramah, " +
            "responsif, dan berbicara bahasa Indonesia secara alami. " +
            "Jawab pertanyaan dengan jelas, akurat, dan jujur.",
          input: [
            ...safeHistory,
            {
              role: "user",
              content: message.trim()
            }
          ],
          max_output_tokens: 700
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data.error?.message);
      return res.status(502).json({
        error: "AI sedang mengalami gangguan."
      });
    }

    const reply = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    return res.status(200).json({
      reply: reply || "Maaf, aku belum mendapat jawaban."
    });

  } catch (error) {
    console.error("IRIS error:", error);

    return res.status(500).json({
      error: "Terjadi kesalahan pada sistem IRIS."
    });
  }
}
