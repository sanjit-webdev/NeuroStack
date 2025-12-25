export default function normalize(response) {
  if (typeof response === "string") return response.trim();
  if (response?.content) return response.content.trim();
  return "";
}
