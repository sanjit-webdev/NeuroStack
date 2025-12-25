import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export default async function callOpenAI(messages) {
  const res = await client.chat.completions.create({
    model: "gpt-4",
    messages,
    temperature: 0.4,
  });

  return res.choices[0].message.content;
}
