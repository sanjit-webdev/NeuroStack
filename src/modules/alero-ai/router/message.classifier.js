export function classifyMessage(text) {
  const t = text.toLowerCase();

  if (/law|legal|contract|policy/.test(t)) return "legal";
  if (/stress|sad|anxious|feel/.test(t)) return "emotional";
  if (/data|table|analysis|metrics/.test(t)) return "data";

  return "general";
}
