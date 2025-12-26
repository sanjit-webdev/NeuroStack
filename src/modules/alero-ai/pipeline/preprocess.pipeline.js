import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import ApiError from "../../../utils/ApiError.js";

/**
 * Pre-process a message for safety, voice, and routing.
 */
export async function preProcessMessageAndFoundPerfectModel(message, options = {}) {
  // 1. Build the prompt (using safety and routing as requested)
  const systemInstruction = buildSystemPrompt(["safety", "routing"]);

  // 2. Call the provider
  // Note: We send the instruction as the system prompt and the user message as content
  const aiResult = await runProvider({
    model: options.model || "gemini-1.5-flash", // Use a fast model for pre-processing
    message: message, // The user's input
    systemPrompt: systemInstruction, // The instructions generated
  });

  console.log("aiResult",aiResult);
  return;

  try {
    // 3. Parse the AI response (Since we instructed it to return ONLY JSON)
    const result = typeof aiResult === "string" ? JSON.parse(aiResult) : aiResult;

    // 4. CHECK SAFETY: Only throw error if isValid is false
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

    // 5. Return the processed data
    return {
      processedText: result.safeMessage || message,
      suggestedModel: result.modelRoute || "GPT4",
    };

  } catch (error) {
    // If it's already an ApiError, re-throw it
    if (error.status === 403) throw error;
    
    // Otherwise, handle JSON parsing errors or unexpected AI behavior
    console.error("AI Pre-processing failed:", error);
    return {
      processedText: message, // Fallback to original message
      suggestedModel: "GPT4",  // Fallback to default model
    };
  }
}