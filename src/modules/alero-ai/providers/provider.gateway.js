import { performance } from "node:perf_hooks";
import ApiError from "../../../utils/ApiError.js";

// Import actual providers
import callOpenAI from "./openai.provider.js";
import callClaude from "./claude.provider.js";
import callGemini from "./gemini.provider.js";

/**
 * Mapping of modelRoute keys to actual provider functions.
 * Using Uppercase to match the output from your AI Router.
 */
const PROVIDERS = {
  GPT4: callOpenAI,
  CLAUDE: callClaude,
  GEMINI: callGemini,
};

/**
 * Run AI provider with a robust fallback mechanism.
 * @param {Object} params
 * @param {string} params.model - Preferred model (GPT4, CLAUDE, GEMINI)
 * @param {string} params.systemInstruction - The system persona or rules
 * @param {string} params.prompt - The user's specific request
 */
export async function runProvider({ model, prompt, systemPrompt = '' }) {
  // 1. Normalize model selection
  const primary = model?.toUpperCase();

  const availableProviders = Object.keys(PROVIDERS);

  // Default to GEMINI if model is missing or not found (reliable fallback)
  const firstChoice = PROVIDERS[primary] ? primary : "GEMINI";

  // 2. Create fallback queue: [Primary, ...others]
  const providersToTry = [
    firstChoice,
    ...availableProviders.filter((p) => p !== firstChoice),
  ];

  let lastError = null;

  for (const providerName of providersToTry) {
    const providerFn = PROVIDERS[providerName];
    const startedAt = performance.now();


    try {
      const finalPrompt = systemPrompt
        ? `Instructions: ${systemPrompt}\n\nUser Message: ${prompt}`
        : prompt;

      const response = await providerFn(finalPrompt);

      return {
        response,
        latency: Math.round(performance.now() - startedAt),
        provider: providerName,
      };
    } catch (error) {
      console.warn(`Provider ${providerName} failed, trying fallback...`);

      lastError = {
        provider: providerName,
        message: error.message,
        at: new Date().toISOString()
      };
      // Loop continues to next available provider
    }
  }

  console.log("providersToTry", providersToTry);
  return;

  // 4. Critical Failure: All providers failed
  throw new ApiError(502, "AI Service Unavailable: All providers failed.", {
    lastError,
    attempted: providersToTry
  });
}