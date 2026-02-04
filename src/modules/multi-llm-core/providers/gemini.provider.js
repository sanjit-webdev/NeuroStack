import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import { MODELS, ROUTES } from "../multi.llm.core.constants.js";

// 1. Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const RoutingSchema = z.object({
  isValid: z.boolean(),
  modelRoute: z.enum(["CHATGPT", "CLAUDE", "GEMINI"]),
  validationMessage: z.string().nullable(),
  word: z.string().nullable(),
});

export const useRagOrNot = z.object({
  shouldSearch: z.boolean(),
  targetFileIds: z.array(z.string()).describe("List of UUIDs for relevant documents"),
  reasoning: z.string(),
  intent: z.enum(["GREETING", "DOCUMENT_QUERY", "GENERAL_KNOWLEDGE", "SYSTEM_COMMAND"])
});

export async function callGeminiGeneric(prompt, systemInstruction = "", selectedModel = 'MAIN', isJSON = false) {
  try {
    const modelId = MODELS[ROUTES.GEMINI][selectedModel];
    let textResponse;

    // 2. Prepare the config
    const config = {
      systemInstruction: systemInstruction || "You are a helpful assistant.",
    };

    if (isJSON) {
      config.responseMimeType = "application/json";
      config.responseJsonSchema = zodToJsonSchema(RoutingSchema);
    }

    // 3. Call the model
    const response = await ai.models.generateContent({
      model: modelId,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config,
    });

    const result = response?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    if (isJSON) {
      const parsed = JSON.parse(result);
      textResponse = JSON.stringify(Array.isArray(parsed)
        ? Object.assign({}, ...parsed)
        : parsed);
    } else {
      textResponse = result;
    }

    // 4. Process usage safely
    const usage = {
      promptTokens: response?.usageMetadata?.promptTokenCount ?? 0,
      responseTokens:
        (response?.usageMetadata?.candidatesTokenCount ?? 0) +
        (response?.usageMetadata?.thoughtsTokenCount ?? 0),
      totalTokens: response?.usageMetadata?.totalTokenCount ?? 0,
    };

    return {
      text: textResponse,
      usage,
      model: modelId,
    };
  } catch (error) {
    throw new Error(`Gemini SDK Error: ${error.message}`);
  }
}

export async function callGeminiStructured(
  text, systemInstruction = "", selectedModel = 'MINI'
) {
  try {
    const modelId = MODELS[ROUTES.GEMINI][selectedModel];

    // 2. Prepare the config
    const config = {
      systemInstruction: systemInstruction || "You are a helpful assistant.",
    };

    config.responseMimeType = "application/json";
    config.responseJsonSchema = zodToJsonSchema(useRagOrNot);

    const response = await ai.models.generateContent({
      model: modelId,
      contents: [{ role: "user", parts: [{ text }] }],
      config,
    });

    const result = response?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    const parsed = JSON.parse(result);
    const jsonResponse = JSON.stringify(Array.isArray(parsed)
      ? Object.assign({}, ...parsed)
      : parsed);

    const usage = {
      promptTokens: response?.usageMetadata?.promptTokenCount ?? 0,
      responseTokens:
        (response?.usageMetadata?.candidatesTokenCount ?? 0) +
        (response?.usageMetadata?.thoughtsTokenCount ?? 0),
      totalTokens: response?.usageMetadata?.totalTokenCount ?? 0,
    };

    return {
      text: jsonResponse,
      usage,
      model: modelId,
    };
  } catch (e) {

  }
}

export async function callGeminiForRag(text) {
  try {
    const response = await ai.models.embedContent({
      model: "models/gemini-embedding-001",
      contents: [text]
    });

    return response.embeddings[0].values;
  } catch (error) {
    console.error("Embedding Error:", error);
    throw error;
  }
}
