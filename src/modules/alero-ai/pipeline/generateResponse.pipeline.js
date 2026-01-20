import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { DEFAULT_PROVIDER } from "../alero.constants.js";
import ApiError from "../../../utils/ApiError.js";
import aiResponseParser from "../utils/aiResponseParser.js"


/**
 * Generate the AI response with safety, tone, and voice applied.
 */
export async function generateResponse(model, userMessage) {
  const systemInstruction = buildSystemPrompt(['voice']);
  try {
    const aiResult = await runProvider({
      model: model || DEFAULT_PROVIDER,
      prompt: userMessage,
      systemPrompt: systemInstruction,
    });

    const safeResponseMessage = aiResult?.response?.candidates?.[0]?.content?.parts?.[0]?.text;

    return {
      responseMessage : safeResponseMessage || userMessage,
      modelUsed : aiResult?.response?.modelVersion,
      responseTokenUsage : aiResult?.response?.usageMetadata
    }

  } catch (error) {
    if (error instanceof ApiError) throw error;

    console.error("generateResponse parsing failed:", error);
    return userMessage;
  }
}
