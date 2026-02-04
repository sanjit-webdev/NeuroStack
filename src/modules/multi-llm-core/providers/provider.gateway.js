import { performance } from "node:perf_hooks";
import ApiError from "../../../utils/ApiError.js";
import { MODEL_TYPE, ROUTES } from "../multi.llm.core.constants.js";
import callOpenAI from "./openai.provider.js";
import callClaude from "./claude.provider.js";
import { callGeminiGeneric, callGeminiForRag, callGeminiStructured } from "./gemini.provider.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";

const PROVIDERS = {
  CHATGPT: callOpenAI,
  CLAUDE: callClaude,
  GEMINI: callGeminiGeneric,
};

const PROVIDERS_FOR_RAG = {
  CHATGPT: callOpenAI,
  CLAUDE: callClaude,
  GEMINI: callGeminiForRag,
};

const STRUCTURED_DATA_PROVIDERS = {
  GEMINI: callGeminiStructured,
};

/**
 * Gateway to run AI providers with fallback.
 * @param {string} tier - 'MAIN' (flagship) or 'MINI' (fast/cheap)
 */
export async function runProvider({ provider, prompt, systemPrompt = '', model = MODEL_TYPE.MAIN, isJson = false }) {
  const primary = provider?.toUpperCase();
  
  const availableProviders = Object.keys(PROVIDERS);
  const firstChoice = PROVIDERS[primary] ? primary : "CHATGPT";
  const providersToTry = [
    firstChoice,
    ...availableProviders.filter((p) => p !== firstChoice),
  ];

  let lastError = null;

  for (const providerName of providersToTry) {
    const providerFn = PROVIDERS[providerName];
    const startedAt = performance.now();

    try {
      const result = await providerFn(prompt, systemPrompt, model, isJson);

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

export async function runProviderForRag(text) {
  const primary = ROUTES?.GEMINI;

  const availableProviders = Object.keys(PROVIDERS_FOR_RAG);
  const firstChoice = PROVIDERS_FOR_RAG[primary] ? primary : "CHATGPT";
  const providersToTry = [
    firstChoice,
    ...availableProviders.filter((p) => p !== firstChoice),
  ];

  let lastError = null;

  for (const providerName of providersToTry) {
    const providerFn = PROVIDERS_FOR_RAG[providerName];
    try {
      return await providerFn(text);
    } catch (error) {
      console.warn(`[Gateway] ${providerName} failed: ${error.message}`);
      lastError = { provider: providerName, message: error.message };
    }
  }

  throw new ApiError(502, "All providers failed.", { lastError });
}

export async function getStructuredDataFromProvider(text, systemPromptKey) {
  const systemInstruction = buildSystemPrompt([systemPromptKey]);

  const primary = ROUTES?.GEMINI;

  const availableProviders = Object.keys(STRUCTURED_DATA_PROVIDERS);
  const firstChoice = STRUCTURED_DATA_PROVIDERS[primary] ? primary : "CHATGPT";
  const providersToTry = [
    firstChoice,
    ...availableProviders.filter((p) => p !== firstChoice),
  ];

  let lastError = null;

  for (const providerName of providersToTry) {
    const providerFn = STRUCTURED_DATA_PROVIDERS[providerName];
    try {
      return await providerFn(text, systemInstruction);
    } catch (error) {
      console.warn(`[Gateway] ${providerName} failed: ${error.message}`);
      lastError = { provider: providerName, message: error.message };
    }
  }

  throw new ApiError(502, "All providers failed.", { lastError });
}