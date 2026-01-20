import OpenAI from "openai";
import ApiError from "../../../utils/ApiError.js";
import { MODELS, ROUTES } from "../alero.constants.js";


const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Call OpenAI Responses API (2026 Standard)
 * Replaces the old chat.completions endpoint
 */
export default async function callOpenAI(prompt, systemInstruction = "", selectedModel) {
  try {
    const model = MODELS[ROUTES.CHATGPT][selectedModel];
    const response = await client.responses.create({
      model, // Flagship 2026 model
      // 'instructions' replaces the system role for better steering
      instructions: systemInstruction || "You are a helpful assistant.",
      input: [
        {
          role: "user",
          content: prompt,
        },
      ],
      store: true, // Recommended: enables stateful persistence for history
    });

    console.log("full response : ", response)

    // The Responses API returns output_text directly
    const choice = response.output_text;

    if (!choice) {
      throw new ApiError({
        statusCode: 502,
        message: "OpenAI returned empty response",
        code: "OPENAI_EMPTY_RESPONSE",
      });
    }

    return {
      text: choice,
      usage: response.usage || null,
      model: response.model,
      responseId: response.id, // Useful for continuing conversations later
    };
  } catch (error) {
    // Normalizing OpenAI's specific error statuses
    if (error?.status) {
      throw new ApiError({
        statusCode: error.status,
        message: `OpenAI API error: ${error.message}`,
        code: "OPENAI_API_ERROR",
        details: { status: error.status, type: error.type },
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