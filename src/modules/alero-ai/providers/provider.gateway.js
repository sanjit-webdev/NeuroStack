import { performance } from "node:perf_hooks";
import ApiError from "../../../utils/ApiError.js";
import { MODEL_TYPE } from "../alero.constants.js";
import callOpenAI from "./openai.provider.js";
import callClaude from "./claude.provider.js";
import callGemini from "./gemini.provider.js";

const PROVIDERS = {
  CHATGPT: callOpenAI,
  CLAUDE: callClaude,
  GEMINI: callGemini,
};

/**
 * Gateway to run AI providers with fallback.
 * @param {string} tier - 'MAIN' (flagship) or 'MINI' (fast/cheap)
 */
export async function runProvider({ provider, prompt, systemPrompt = '', model = MODEL_TYPE.MAIN }) {

  const primary = provider?.toUpperCase();
  
  const availableProviders = Object.keys(PROVIDERS);

  // console.log(availableProviders);
  // return;
  const result = await callClaude(prompt, systemPrompt, model);
  console.log(result);
  return;

  const firstChoice = PROVIDERS[primary] ? primary : "GEMINI";
  const providersToTry = [
    firstChoice,
    ...availableProviders.filter((p) => p !== firstChoice),
  ];

  let lastError = null;

  for (const providerName of providersToTry) {
    const providerFn = PROVIDERS[providerName];
    const startedAt = performance.now();

    try {
      // Pass the tier down so the provider can pick the right model string
      const result = await providerFn(prompt, systemPrompt, tier);

      return {
        ...result,
        latency: Math.round(performance.now() - startedAt),
        provider: providerName,
      };
    } catch (error) {
      console.warn(`[Gateway] ${providerName} failed: ${error.message}`);
      lastError = { provider: providerName, message: error.message };
    }
  }

  throw new ApiError(502, "All providers failed.", { lastError });
}