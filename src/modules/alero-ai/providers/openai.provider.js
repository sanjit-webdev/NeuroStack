import OpenAI from "openai";
import ApiError from "../../../utils/ApiError.js";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Call OpenAI Chat Completions
 * Returns normalized payload for orchestrator
 */
export default async function callOpenAI(messages) {
  try {
    const response = await client.chat.completions.create({
      model: "gpt-4",
      messages,
      temperature: 0.4,
      timeout: 20_000, // 20s hard timeout
    });

    const choice = response?.choices?.[0]?.message?.content;

    if (!choice) {
      throw new ApiError({
        statusCode: 502,
        message: "OpenAI returned empty response",
        code: "OPENAI_EMPTY_RESPONSE",
        details: { responseId: response?.id },
      });
    }

    return {
      text: choice,
      usage: response.usage || null, // prompt_tokens, completion_tokens, total_tokens
      model: response.model,
    };
  } catch (error) {
    /**
     * OpenAI SDK error normalization
     */
    if (error?.status) {
      throw new ApiError({
        statusCode: error.status,
        message: "OpenAI API error",
        code: "OPENAI_API_ERROR",
        details: {
          status: error.status,
          type: error.type,
          code: error.code,
        },
        cause: error,
      });
    }

    if (error?.name === "AbortError") {
      throw new ApiError({
        statusCode: 504,
        message: "OpenAI request timed out",
        code: "OPENAI_TIMEOUT",
        details: { timeoutMs: 20_000 },
        cause: error,
      });
    }

    throw new ApiError({
      statusCode: 502,
      message: "OpenAI request failed",
      code: "OPENAI_UNKNOWN_ERROR",
      cause: error,
    });
  }
}
