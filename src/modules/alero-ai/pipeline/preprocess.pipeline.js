import { runProvider } from "../providers/provider.gateway.js";
import { DEFAULT_MODEL } from "../alero.constants.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import ApiError from "../../../utils/ApiError.js";
import aiResponseParser from "../utils/aiResponseParser.js";

/**
 * Pre-process a message for safety, voice, and routing.
 */
export async function processMessageAndChooseModel(message, options = {}) {
  const systemInstruction = buildSystemPrompt(["safety", "routing"]);

  try {
    const aiResult = await runProvider({
      model: options?.model || DEFAULT_MODEL,
      prompt: message,
      systemPrompt: systemInstruction,
    });


    const parsedText =
      aiResult?.response?.candidates?.[0]?.content?.parts?.[0]?.text;
    const result = aiResponseParser.parseGeminiJson(parsedText);

    console.log("preprocess result ",parsedText)



    if (result.isValid === false) {
      throw new ApiError(403, "Request blocked by safety policy", {
        failureType: "SAFETY",
        blockedReason: "BANNED_KEYWORD",
        blockedKeyword: result.word,
        userFacingMessage:
          result.validationMessage || "I’m unable to assist with that request.",
        modelUsed: "safety-layer",
        wasProviderCalled: true,
      });
    }

    return {
      processedText: result.safeMessage || message,
      suggestedModel: result.modelRoute || "GPT4",
      requestTokenUsage: aiResult?.response?.usageMetadata,
    };
  } catch (error) {
    // 🚨 Never swallow safety or domain errors
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("AI Pre-processing failed:", error);

    // Soft fallback only for unknown failures
    return {
      processedText: message,
      suggestedModel: "GPT4",
    };
  }
}
