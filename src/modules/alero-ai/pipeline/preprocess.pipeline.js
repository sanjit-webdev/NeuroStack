import { runProvider } from "../providers/provider.gateway.js";
import { ROUTES, MODEL_TYPE } from "../alero.constants.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import ApiError from "../../../utils/ApiError.js";
import aiResponseParser from "../utils/aiResponseParser.js";

/**
 * Pre-process a message for safety, voice, and routing.
 */
export async function processMessageAndChooseModel(message) {
  // 1. Build the routing/safety instructions
  const systemInstruction = buildSystemPrompt(["safety", "routing"]);

  try {
    // 2. Call Gemini-3-Flash (Mini) for fast, cheap preprocessing
    const aiResult = await runProvider({
      provider: ROUTES.CHATGPT,
      model: MODEL_TYPE.MINI,
      prompt: message,
      systemPrompt: systemInstruction,
    });

    return;

    // 3. Extract text from the standardized result object
    const parsedText = aiResult.text;
    const result = aiResponseParser.parseGeminiJson(parsedText);

    console.log("[Pre-process] Raw AI Output:", parsedText);

    if (result.isValid === false) {
      throw new ApiError(403, "Request blocked by safety policy", {
        failureType: "SAFETY",
        userFacingMessage: result.validationMessage || "I’m unable to assist with that request.",
      });
    }

    return {
      processedText: result.safeMessage || message,
      suggestedModel: result.modelRoute || "GPT", // e.g., "GPT", "CLAUDE"
      requestTokenUsage: aiResult.usage,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    
    console.error("AI Pre-processing failed:", error);
    // Fallback to default if safety layer crashes
    return {
      processedText: message,
      suggestedModel: "GPT",
    };
  }
}