import { performance } from "node:perf_hooks";

import { buildPrompt } from "./utils/prompt.builder.js";
import { processMessageAndChooseModel } from "./pipeline/preprocess.pipeline.js";
import { generateResponse } from "./pipeline/generateResponse.pipeline.js";

import { estimateTotalTokens } from "./utils/token.estimator.js";
import { calculateCost } from "./utils/cost.calculator.js";

import { logSuccess, logFailure } from "./analytics/alero.analytics.js";
import ApiError from "../../utils/ApiError.js";

export async function generateAleroResponse({
  user,
  message,
  history = [],
}) {
  const startedAt = performance.now();

  let context;
  let providerResult;

  try {
    // Preprocess: Safety check + LLM routing
    const preProcessedResult = await processMessageAndChooseModel(message);
    const { processedText, suggestedModel } = preProcessedResult;

    const prompt = buildPrompt({
      message: processedText,
      history,
    });

    context = { user, history, prompt };

    // Main LLM call: safety + voice/tone in one step
    providerResult = await generateResponse(suggestedModel, prompt);

    // Token estimation
    const tokens = estimateTotalTokens({
      prompt,
      response: providerResult,
      model: suggestedModel,
    });

    // Cost calculation
    const cost = calculateCost({
      model: suggestedModel,
      promptTokens: tokens.promptTokens,
      responseTokens: tokens.responseTokens,
    });

    // Async analytics logging
    await logSuccess({
      context,
      output: providerResult,
      providerLatency: providerResult.latency,
      totalLatency: Math.round(performance.now() - startedAt),
      tokens,
      cost,
    });

    return providerResult;

  } catch (error) {
    const errorContext = context ?? { user, message };

    if (error instanceof ApiError && error.meta?.failureType === "SAFETY_BLOCK") {
      await logFailure({
        context: errorContext,
        error,
        totalLatency: Math.round(performance.now() - startedAt),
      });

      return error.meta.userFacingMessage;
    }

    await logFailure({
      context: errorContext,
      error,
      totalLatency: Math.round(performance.now() - startedAt),
    });

    throw error;
  }
}
