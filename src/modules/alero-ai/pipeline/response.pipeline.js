import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { DEFAULT_MODEL } from "../alero.constants.js";
import ApiError from "../../../utils/ApiError.js"; // Ensure consistency with your error handling

/**
 * Post-process the AI's response to ensure safety and apply voice/tone branding.
 */
export async function postProcessResponse(rawText, options = {}) {
  // 1. Build instructions for Safety and Voice only
  const systemInstruction = buildSystemPrompt(['safety', 'voice']);

  // 2. Call a fast model (like Gemini Flash) to act as a "Filter Layer"
  const aiResult = await runProvider({
    model: options.model || DEFAULT_MODEL, 
    prompt: rawText, // The primary AI's output that needs cleaning
    systemPrompt: systemInstruction,
  });

  try {
    // 3. Parse the JSON result from the filter layer
    const result = typeof aiResult === "string" ? JSON.parse(aiResult) : aiResult;

    // 4. CHECK SAFETY: If the primary AI generated something unsafe, block it here
    if (result.isBlocked === true || result.isValid === false) {
      throw new ApiError(500, "AI generated unsafe content", {
        failureType: "POST_PROCESS_BLOCK",
        blockedKeyword: result.blockedKeyword || result.word,
        userFacingMessage: "The response was filtered for safety reasons.",
      });
    }

    // 5. Return the voice-normalized "safe" message
    // If the AI failed to provide a safeMessage, fallback to the raw text
    return result.safeMessage || rawText;

  } catch (error) {
    if (error instanceof ApiError) throw error;

    // Fallback: If parsing fails, we return the raw text to avoid breaking the user experience,
    // unless you prefer to be strict and throw an error.
    console.error("Post-processing JSON parse failed:", error);
    return rawText;
  }
}