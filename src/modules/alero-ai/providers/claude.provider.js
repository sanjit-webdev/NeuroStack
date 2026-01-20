import Anthropic from "@anthropic-ai/sdk";
import { MODELS, ROUTES } from "../alero.constants.js";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export default async function callClaude(prompt, systemInstruction = "", selectedModel = 'MAIN') {
  try {
    console.log("systemInstruction",systemInstruction)
    // Correctly select the model based on the tier (MAIN or MINI)
    const modelId = MODELS[ROUTES.CLAUDE][selectedModel];

    const message = await anthropic.messages.create({
      model: modelId,
      max_tokens: 1024,
      system: "follow the system instruction only : "+systemInstruction, // Native system prompt support
      messages: [
        { role: "user", content: prompt }
      ],
      // 2026 feature: Enable this for Opus models to see reasoning
      // thinking: { type: "enabled", budget_tokens: 1024 } 
    });

    console.log("message",message);
    return;


    return {
      text: message.content[0].text,
      usage: message.usage, // Returns { input_tokens, output_tokens }
      model: modelId
    };
  } catch (error) {
    // SDK errors are more descriptive than generic axios errors
    const errorMsg = error.message || "An unknown error occurred with Claude";
    throw new Error(`Claude SDK Error (${selectedModel}): ${errorMsg}`);
  }
}