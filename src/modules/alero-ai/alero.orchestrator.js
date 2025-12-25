import { performance } from "node:perf_hooks";

import { classifyMessage } from "./router/message.classifier.js";
import routeModel from "./router/model.router.js";
import { buildPrompt } from "./utils/prompt.builder.js";
import { runProvider } from "./providers/provider.gateway.js";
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
    const model = routeModel({ user, message });

    const prompt = buildPrompt({
        message,
        history,
        model,
    });

    const context = {
        user,
        message,
        history,
        model,
        prompt,
    };

    

    try {
        /* 1️⃣ Call provider */
        const providerResult = await runProvider(context);
        console.log(providerResult);
        return;
        // { raw, latency, usage? }

        /* 2️⃣ Post-process response */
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
            context,
            error,
            totalLatency: Math.round(performance.now() - startedAt),
        });

        throw error;
    }
}
