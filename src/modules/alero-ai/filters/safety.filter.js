const banned = ["illegal", "exploit", "hack"];

export default function applySafety(text) {
  for (const word of banned) {
    if (text.toLowerCase().includes(word)) {
      return "I’m unable to assist with that request.";
    }
  }
  return text;
}
