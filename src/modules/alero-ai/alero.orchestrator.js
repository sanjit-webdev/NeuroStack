import { performance } from "node:perf_hooks";

import { classifyMessage } from "./router/message.classifier.js";
import routeModel from "./router/model.router.js";
import { buildPrompt } from "./utils/prompt.builder.js";
import { runProvider } from "./providers/provider.gateway.js";

import { preProcessMessage } from "./pipeline/preprocess.pipeline.js";
import { postProcessResponse } from "./pipeline/response.pipeline.js";

import { estimateTotalTokens } from "./utils/token.estimator.js";
import { calculateCost } from "./utils/cost.calculator.js";

import { logSuccess, logFailure } from "./analytics/alero.analytics.js";

export async function generateAleroResponse({
  user,
  message,
  history = [],
}) {
  const startedAt = performance.now();

  let context;

  try {
    /* 0️⃣ Pre-process user input */
    const safeMessage = preProcessMessage(message);

    const category = classifyMessage(safeMessage);
    const model = routeModel({ user, message: safeMessage });

    const prompt = buildPrompt({
      message: safeMessage,
      history,
      model,
    });

    context = {
      user,
      message: safeMessage,
      history,
      category,
      model,
      prompt,
    };

    /* 1️⃣ Call provider */
    const providerResult = await runProvider(context);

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
    await logFailure({
      context: context ?? { user, message },
      error,
      totalLatency: Math.round(performance.now() - startedAt),
    });
    throw error;
  }
}
