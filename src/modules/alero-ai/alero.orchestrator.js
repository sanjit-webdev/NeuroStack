import { performance } from "node:perf_hooks";

import { buildPrompt } from "./utils/prompt.builder.js";
import { runProvider } from "./providers/provider.gateway.js";

import { processMessageAndChooseModel } from "./pipeline/preprocess.pipeline.js";
import { postProcessResponse } from "./pipeline/response.pipeline.js";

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

  try {
    const preProcessedResult = processMessageAndChooseModel(message);

    const prompt = buildPrompt({
      message: preProcessedResult.processedText,
      history,
    });

    context = {
      user,
      history,
      prompt,
    };

    /* 1️⃣ Call provider */
    const providerResult = await runProvider(preProcessedResult.suggestedModel,context);

    /* 2️⃣ Post-process model response */
    const output = postProcessResponse(providerResult.raw);

    /* 3️⃣ Token estimation */
    const tokens = estimateTotalTokens({
      prompt,
      response: output,
      model,
    });

    /* 4️⃣ Cost calculation */
    const cost = calculateCost({
      model,
      promptTokens: tokens.promptTokens,
      responseTokens: tokens.responseTokens,
    });

    /* 5️⃣ Async analytics logging */
    await logSuccess({
      context,
      output,
      providerLatency: providerResult.latency,
      totalLatency: Math.round(performance.now() - startedAt),
      tokens,
      cost,
    });

    return output;
  } catch (error) {

    if (error instanceof ApiError && error.meta?.failureType === "SAFETY_BLOCK") {
      await logFailure({
        context: context ?? { user, message },
        error,
        totalLatency: Math.round(performance.now() - startedAt),
      });

      return error.meta.userFacingMessage;
    }

    await logFailure({
      context: context ?? { user, message },
      error,
      totalLatency: Math.round(performance.now() - startedAt),
    });
    throw error;
  }
}
