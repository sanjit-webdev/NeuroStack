import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { ROUTES, MODEL_TYPE } from "../multi.llm.core.constants.js";

import ApiError from "../../../utils/ApiError.js";
import aiResponseParser from "../utils/aiResponseParser.js"


/**
 * Generate the AI response with safety, tone, and voice applied.
 */
export async function generateResponse(provider, userMessage) {
  const systemInstruction = buildSystemPrompt(['voice']);
  try {
    const aiResult = await runProvider({
      provider,
      model: MODEL_TYPE.MAIN,
      prompt: userMessage,
      systemPrompt: systemInstruction,
    });

    return {
      responseMessage : aiResult.text,
      modelUsed: aiResult?.model,
      responseTokenUsage: aiResult?.usage
    }

  } catch (error) {
    if (error instanceof ApiError) throw error;

    console.error("generateResponse parsing failed:", error);
    return userMessage;
  }
}
