import axios from "axios";

export default async function callGemini(prompt) {
  try {
    const res = await axios.post(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        contents: [{ parts: [{ text: prompt }] }],
      },
      {
        headers: {
          "x-goog-api-key": process.env.GEMINI_API_KEY, // Your Google API Key
          "Content-Type": "application/json",
        },
      }
    );

    // console.log("Gemini response:", res.data);
    // console.log("===== FULL AXIOS RESPONSE =====");
    // console.dir(res.data, { depth: null });

    return res.data;
  } catch (error) {
    console.error("Error calling Gemini API:", error.response?.data || error.message);
    return `Error: ${error.message}`;
  }
}
