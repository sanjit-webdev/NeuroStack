import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { DEFAULT_MODEL } from "../alero.constants.js";
import ApiError from "../../../utils/ApiError.js";

/**
 * Generate the AI response with safety, tone, and voice applied.
 */
export async function generateResponse(model, userMessage) {
  const systemInstruction = buildSystemPrompt(['voice']);

  try {
    const aiResult = await runProvider({
      model: model || DEFAULT_MODEL,
      prompt: userMessage,
      systemPrompt: systemInstruction,
    });

    const result = typeof aiResult === "string" ? JSON.parse(aiResult) : aiResult;
    if (result.isBlocked === true || result.isValid === false) {
      throw new ApiError(500, "AI generated unsafe content", {
        failureType: "SAFETY_BLOCK",
        blockedKeyword: result.blockedKeyword || result.word,
        userFacingMessage: "The response was filtered for safety reasons.",
      });
    }

    return result.safeMessage || userMessage;

  } catch (error) {
    if (error instanceof ApiError) throw error;

    console.error("generateResponse parsing failed:", error);
    return userMessage;
  }
}
