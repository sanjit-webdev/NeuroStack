import routeModel from "./router/model.router.js";
import { buildPrompt } from "./utils/prompt.builder.js";
import normalize from "./utils/response.normalizer.js";
import applyVoice from "./filters/voice.filter.js";
import applySafety from "./filters/safety.filter.js";

import callOpenAI from "./providers/openai.provider.js";
import callClaude from "./providers/claude.provider.js";
import callGemini from "./providers/gemini.provider.js";

export const generateAleroResponse = async ({ user, message, history }) => {
  const route = routeModel({ user, message });
  console.log(route);
  return;

  const prompt = buildPrompt({ route, message, history });

  let raw;

  switch (route) {
    case "claude":
      raw = await callClaude(prompt);
      break;
    case "gemini":
      raw = await callGemini(prompt);
      break;
    default:
      raw = await callOpenAI(prompt);
  }

  let output = normalize(raw);
  output = applyVoice(output);
  output = applySafety(output);

  return output;
};
