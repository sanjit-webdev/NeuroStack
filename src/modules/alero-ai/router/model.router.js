import { ROUTES } from "../alero.constants.js";

export default function routeModel({ user, message }) {
  const text = message.toLowerCase();

  if (/legal|contract|law|policy/.test(text)) return ROUTES.GPT4;
  if (/stress|sad|anxious|feel/.test(text)) return ROUTES.CLAUDE;
  if (/data|analysis|statistics|table/.test(text)) return ROUTES.GEMINI;

  return ROUTES.GPT4;
}
