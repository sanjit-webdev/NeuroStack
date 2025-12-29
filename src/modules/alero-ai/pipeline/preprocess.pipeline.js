import { runProvider } from "../providers/provider.gateway.js";
import { DEFAULT_MODEL } from "../alero.constants.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import ApiError from "../../../utils/ApiError.js";


/**
 * Pre-process a message for safety, voice, and routing.
 */
export async function processMessageAndChooseModel(message, options = {}) {
  const systemInstruction = buildSystemPrompt(["safety", "routing"]);

  const aiResult = await runProvider({
    model: options?.model || DEFAULT_MODEL, 
    prompt: message,
    systemPrompt: systemInstruction,
  });

  try {
    const result = typeof aiResult === "string" ? JSON.parse(aiResult) : aiResult;

    if (result.isValid === false) {
      throw new ApiError(403, "Request blocked by safety policy", {
        failureType: "SAFETY_BLOCK",
        blockedReason: "BANNED_KEYWORD",
        blockedKeyword: result.word,
        userFacingMessage: result.validationMessage || "I’m unable to assist with that request.",
        modelUsed: "safety-layer",
        wasProviderCalled: true,
      });
    }
    
    return {
      processedText: result.safeMessage || message,
      suggestedModel: result.modelRoute || "GPT4",
    };

  } catch (error) {
    if (error.status === 403) throw error;

    console.error("AI Pre-processing failed:", error);
    return {
      processedText: message,
      suggestedModel: "GPT4",
    };
  }
}