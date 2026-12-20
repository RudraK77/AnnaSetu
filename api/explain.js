export default async function handler(req, res) {
  if (req.method !== "POST" || !process.env.GROQ_API_KEY)
    return res.status(503).end();
  const { quantity, data } = req.body || {};
  const valid = (x) => Number.isInteger(x) && x > 0 && x <= 600;
  if (
    !valid(quantity) ||
    !Array.isArray(data) ||
    !data.length ||
    data.length > 3 ||
    !data.every(
      (a) => a && valid(a.amount) && valid(a.minutes) && valid(a.centre),
    )
  )
    return res.status(400).end();
  const facts = data.map(({ centre, amount, minutes }) => ({
    centre,
    amount,
    minutes,
  }));
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.GROQ_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
      max_completion_tokens: 1024,
      messages: [
        {
          role: "user",
          content:
            "Explain this proposed split in 35 words. Goal: cover as much as possible with up to three eligible centres then minimise combined distance. Mention centre numbers, quantities and estimated minutes. Never claim safety or delivery. " +
            JSON.stringify({ quantity, facts }),
        },
      ],
    }),
  });
  if (!r.ok) return res.status(502).end();
  res.json({ text: (await r.json()).choices[0].message.content });
}
