import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { DEFAULT_MODEL } from "../alero.constants.js";
import ApiError from "../../../utils/ApiError.js";

/**
 * Generate a concise summary for a user–assistant exchange.
 */
export async function summarizeMessage(messageString) {
  const systemPrompt = buildSystemPrompt(["summary"]);

  try {
    const aiResult = await runProvider({
      model : DEFAULT_MODEL,
      prompt: messageString,
      systemPrompt,
    });

    const summary =
      aiResult?.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      null;

    return summary;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("summarizeMessage failed:", error);
    return null; // never break the main flow
  }
}
