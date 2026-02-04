import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { MODELS, ROUTES } from "../multi.llm.core.constants.js";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export default async function callClaude(prompt, systemInstruction = "", selectedModel = 'MAIN', isJSON = false) {
  try {
    const modelId = MODELS[ROUTES.CLAUDE][selectedModel];
    
    const requestOptions = {
      model: modelId,
      max_tokens: 1024,
      system: systemInstruction || "You are a helpful assistant.",
      messages: [{ role: "user", content: prompt }],
    };

    let response;

    if (isJSON) {
      requestOptions.output_format = {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            isValid: { type: "boolean" },
            modelRoute: { type: "string", enum: ["CHATGPT", "CLAUDE", "GEMINI"] },
            validationMessage: { type: ["string", "null"] },
            word: { type: ["string", "null"] }
          },
          required: ["isValid", "modelRoute", "validationMessage", "word"],
          additionalProperties: false
        }
      };

      // In 2026, .parse() is the preferred way for Structured Outputs
      response = await anthropic.beta.messages.parse(requestOptions);
    }else{
      response = await anthropic.messages.create(requestOptions);
    }
    
    const usage = {
      promptTokens: response.usage?.input_tokens ?? 0,
      responseTokens: response.usage?.output_tokens ?? 0,
      totalTokens: (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0),
    };

    return {
      text: response.content[0].text,
      usage,
      model: modelId
    };

  } catch (error) {
    throw new Error(`Claude SDK Error: ${error.message}`);
  }
}