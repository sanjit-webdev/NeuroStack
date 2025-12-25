import callOpenAI from "./openai.provider.js";
import callClaude from "./claude.provider.js";
import callGemini from "./gemini.provider.js";
import { performance } from "node:perf_hooks";

const PROVIDERS = {
  openai: callOpenAI,
  claude: callClaude,
  gemini: callGemini,
};

export async function runProvider({ model, prompt }) {
  const start = performance.now();

  const providerFn = PROVIDERS[model] || PROVIDERS.openai;
  const raw = await providerFn(prompt);

  return {
    raw,
    latency: Math.round(performance.now() - start),
  };
}
