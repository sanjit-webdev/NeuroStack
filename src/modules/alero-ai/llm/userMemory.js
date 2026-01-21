import { runProvider } from "../providers/provider.gateway.js";
import { buildSystemPrompt } from "../utils/aiFilterInstructions.js";
import { DEFAULT_PROVIDER, MODEL_TYPE } from "../alero.constants.js";
import ApiError from "../../../utils/ApiError.js";
import aiResponseParser from "../utils/aiResponseParser.js";


/**
 * Generate a concise summary for a user–assistant exchange.
 */
export async function userMemoryBuild(messageString) {
  const systemPrompt = buildSystemPrompt(["memory"]);

  try {
    const aiResult = await runProvider({
      provider: DEFAULT_PROVIDER,
      model: MODEL_TYPE.MINI,
      prompt: messageString,
      systemPrompt,
    });
    console.log(aiResponseParser.parseGeminiJson(aiResult.text))

    return aiResult;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("user history capture failed:", error);
    return null; // never break the main flow
  }
}
