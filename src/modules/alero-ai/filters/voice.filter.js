export default function applyVoice(text) {
  return text
    .replace(/as an ai language model/gi, "")
    .replace(/i am an ai/gi, "")
    .trim();
}
