import axios from "axios";

export default async function callGemini(prompt, systemInstruction = "") {
  try {
    const res = await axios.post(
      "https://generativelanguage.googleapis.com/v1/models/gemini-3-flash:generateContent",
      {
        // 2026 update: Separate system_instruction for better steering
        system_instruction: {
          parts: [{ text: systemInstruction || "You are a helpful assistant." }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        // 2026 "Thinking" config (optional, set to true for complex logic)
        generationConfig: {
          thinking: false 
        }
      },
      {
        headers: {
          "x-goog-api-key": process.env.GEMINI_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    // Simplified extraction for 2026 SDK/API
    const text = res.data.candidates?.[0]?.content?.parts?.[0]?.text;

    return {
      text: text || "No response generated",
      usage: res.data.usageMetadata,
      model: "gemini-3-flash"
    };
  } catch (error) {
    const errorMsg = error.response?.data?.error?.message || error.message;
    throw new Error(`Gemini Error: ${errorMsg}`);
  }
}