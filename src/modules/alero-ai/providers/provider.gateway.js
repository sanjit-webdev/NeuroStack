import { performance } from "node:perf_hooks";
import ApiError from "../../../utils/ApiError.js";

import callOpenAI from "./openai.provider.js";
import callClaude from "./claude.provider.js";
import callGemini from "./gemini.provider.js";

const PROVIDERS = {
  openai: callOpenAI,
  claude: callClaude,
  gemini: callGemini,
};

export async function runProvider({ model, prompt }) {
  const providerFn = PROVIDERS[model] || PROVIDERS.openai;
  const providerName = PROVIDERS[model] ? model : "openai";

  const startedAt = performance.now();

  try {
    const raw = await providerFn(prompt);

    return {
      raw,
      latency: Math.round(performance.now() - startedAt),
      provider: providerName,
    };
  } catch (error) {
    const latency = Math.round(performance.now() - startedAt);

    /**
     * Normalize provider errors
     * This keeps orchestrator + analytics clean
     */
    throw new ApiError(502, "AI provider request failed", {
      provider: providerName,
      latencyMs: latency,
      originalMessage: error.message,
    });
  }
}
