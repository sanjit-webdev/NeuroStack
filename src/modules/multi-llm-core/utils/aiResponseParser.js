const aiResponseParser = {
  parseGeminiJson: (text) => {
    // 1. If already parsed JSON
    if (typeof text === "object" && text !== null) {
      return text;
    }

    // 2. Must be string
    if (typeof text !== "string") {
      return null;
    }

    try {
      let cleaned = text
        // Remove code fences: ```json, ```js, ```
        .replace(/```(?:json|js)?/gi, "")
        .replace(/```/g, "")
        .trim();

      // 3. Try direct JSON parse
      try {
        return JSON.parse(cleaned);
      } catch {
        // 4. Try extracting JSON object
        const objectMatch = cleaned.match(/\{[\s\S]*?\}/);
        if (objectMatch) {
          return JSON.parse(objectMatch[0]);
        }

        // 5. Try extracting JSON array
        const arrayMatch = cleaned.match(/\[[\s\S]*?\]/);
        if (arrayMatch) {
          return JSON.parse(arrayMatch[0]);
        }

        return null;
      }
    } catch (err) {
      console.error("Failed to parse Gemini JSON:", err, { text });
      return null;
    }
  },
};

export default aiResponseParser;
