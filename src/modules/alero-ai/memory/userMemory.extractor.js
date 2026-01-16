/**
 * Extracts user-related memory from a given text.
 * Returns structured key-value pairs for storing in UserMemory.
 *
 * @param {string} text - User message text
 * @returns {Promise<Array<{key: string, value: string, source: string, confidence: number}>>}
 */
export async function extractUserMemory(text) {
  if (!text || typeof text !== "string") return [];

  const memories = [];
  const normalizedText = text.trim().toLowerCase();

  // --- Name extraction ---
  // Matches: "my name is Heena", "I'm John", "I am Alice"
  const namePatterns = [
    /\bmy name is\s+([a-zA-Z]+)\b/g,
    /\bi am\s+([a-zA-Z]+)\b/g,
    /\bi'm\s+([a-zA-Z]+)\b/g,
  ];
  for (const pattern of namePatterns) {
    let match;
    while ((match = pattern.exec(normalizedText)) !== null) {
      memories.push({
        key: "name",
        value: capitalize(match[1]),
        source: "explicit",
        confidence: 0.95,
      });
    }
  }

  // --- Profession extraction ---
  // Matches: "I am a developer", "I'm a designer", "my job is teacher"
  const professionPatterns = [
    /\bi am a\s+([a-zA-Z\s]+)\b/g,
    /\bi'm a\s+([a-zA-Z\s]+)\b/g,
    /\bmy job is\s+([a-zA-Z\s]+)\b/g,
  ];
  for (const pattern of professionPatterns) {
    let match;
    while ((match = pattern.exec(normalizedText)) !== null) {
      memories.push({
        key: "profession",
        value: capitalize(match[1].trim()),
        source: "explicit",
        confidence: 0.9,
      });
    }
  }

  // --- Preferred tone / style ---
  // Matches: "I prefer informal tone", "I like a friendly style"
  const tonePatterns = [
    /\b(?:prefer|like)\s+(informal|formal|friendly|professional)\b/g,
  ];
  for (const pattern of tonePatterns) {
    let match;
    while ((match = pattern.exec(normalizedText)) !== null) {
      memories.push({
        key: "preferred_tone",
        value: match[1],
        source: "explicit",
        confidence: 0.85,
      });
    }
  }

  // --- Location extraction (optional) ---
  // Matches: "I live in Paris", "I'm from India"
  const locationPatterns = [
    /\bi live in\s+([a-zA-Z\s]+)\b/g,
    /\bi'm from\s+([a-zA-Z\s]+)\b/g,
  ];
  for (const pattern of locationPatterns) {
    let match;
    while ((match = pattern.exec(normalizedText)) !== null) {
      memories.push({
        key: "location",
        value: capitalize(match[1].trim()),
        source: "explicit",
        confidence: 0.8,
      });
    }
  }

  // --- Interests extraction (optional) ---
  // Matches: "I like football", "My hobbies are painting"
  const interestPatterns = [
    /\bi like\s+([a-zA-Z\s]+)\b/g,
    /\bmy hobbies are\s+([a-zA-Z\s]+)\b/g,
  ];
  for (const pattern of interestPatterns) {
    let match;
    while ((match = pattern.exec(normalizedText)) !== null) {
      memories.push({
        key: "interest",
        value: capitalize(match[1].trim()),
        source: "explicit",
        confidence: 0.8,
      });
    }
  }

  // Can easily add more keys like age, favorite color, or pronouns

  return memories;
}

/**
 * Capitalize first letter of each word
 */
function capitalize(str) {
  return str.replace(/\b\w/g, (c) => c.toUpperCase());
}
