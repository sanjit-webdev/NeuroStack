import { performance } from "node:perf_hooks";
import { classifyMessage } from "./router/message.classifier.js";
import routeModel from "./router/model.router.js";
import { buildPrompt } from "./utils/prompt.builder.js";
import { runProvider } from "./providers/provider.gateway.js";
import { postProcessResponse } from "./pipeline/response.pipeline.js";
import { logSuccess, logFailure } from "./analytics/alero.analytics.js";

export async function generateAleroResponse({
    user,
    message,
    history,
    reqMeta,
}) {

    const tokens = estimateTotalTokens({
        prompt,
        response: output,
    });

    const cost = calculateCost({
        model,
        promptTokens: tokens.promptTokens,
        responseTokens: tokens.responseTokens,
    });
    const startedAt = performance.now();

    const context = {
        user,
        message,
        history,
        reqMeta,
        category: classifyMessage(message),
        model: routeModel({ user, message }),
        prompt: buildPrompt({ message, history }),
    };

    try {
        const providerResult = await runProvider(context);
        const output = postProcessResponse(providerResult.raw);

        await logSuccess({
            context,
            output,
            providerLatency: providerResult.latency,
            totalLatency: performance.now() - startedAt,
        });

        return output;
    } catch (error) {
        await logFailure({
            context,
            error,
            totalLatency: performance.now() - startedAt,
        });

        throw error;
    }
}
