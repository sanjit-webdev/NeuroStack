import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { DEFAULT_PROVIDER , MODEL_TYPE} from "../multi.llm.core.constants.js";
import ApiError from "../../../utils/ApiError.js";

/**
 * Generate a concise summary for a user–assistant exchange.
 */
export async function summarizeMessage(messageString) {
  const systemPrompt = buildSystemPrompt(["summary"]);

  try {
    const aiResult = await runProvider({
      provider: DEFAULT_PROVIDER,
      model: MODEL_TYPE.MINI,
      prompt: messageString,
      systemPrompt
    });

    return aiResult;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("summarizeMessage failed:", error);
    return null; // never break the main flow
  }
}
