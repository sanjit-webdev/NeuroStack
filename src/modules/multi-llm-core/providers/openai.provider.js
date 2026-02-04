import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import ApiError from "../../../utils/ApiError.js";
import { MODELS, ROUTES } from "../multi.llm.core.constants.js";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Zod Schema for Routing & Safety
 * This provides the 'strict' schema validation required by GPT-5/4o in 2026.
 */
const RoutingSchema = z.object({
  isValid: z.boolean(),
  modelRoute: z.enum(["CHATGPT", "CLAUDE", "GEMINI"]),
  validationMessage: z.string().nullable(),
  word: z.string().nullable()
});

export default async function callOpenAI(prompt, systemInstruction = "", selectedModel = 'MAIN', isJSON = false) {
  try {
    const model = MODELS[ROUTES.CHATGPT][selectedModel];
    
    // Prepare base options
    const options = {
      model: model,
      instructions: systemInstruction || "You are a helpful assistant.",
      input: [{ role: "user", content: prompt }],
    };

    let response_output_text;

    if (isJSON) {
      options.text = {
        format: zodTextFormat(RoutingSchema, "routing_validation")
      };

      /**
       * In 2026, .parse() is the preferred helper for Structured Outputs.
       * It populates 'output_parsed' with a typed object.
       */
      const response = await client.responses.parse(options);
      response_output_text = response.output_parsed;
    }

    // Default chat flow (non-JSON)
    const response = await client.responses.create(options);
    response_output_text = response.output_text;

    const usage = {
      promptTokens: response?.usage?.input_tokens ?? 0,
      responseTokens:
        (response?.usage?.output_tokens ?? 0) ,
      totalTokens: response?.usage?.total_tokens ?? 0,
    };
    
    return {
      text: response_output_text,
      usage,
      model: response.model
    };

  } catch (error) {
    // Correct status code extraction to prevent RangeError in your middleware
    const status = typeof error.status === 'number' ? error.status : 502;
    throw new ApiError(status, `OpenAI API error: ${error.message}`, "OPENAI_API_ERROR");
  }
}