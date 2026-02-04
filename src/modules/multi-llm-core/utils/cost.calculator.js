const MODEL_PRICING = {
  chatgpt: { input: 0.000005, output: 0.000015 },
  claude: { input: 0.000008, output: 0.000024 },
  gemini: { input: 0.0000025, output: 0.0000075 },
};

export function calculateCost({ model, inputTokens = 0, outputTokens = 0 }) {
  const pricing = MODEL_PRICING[model];
  if (!pricing) return 0;

  const total =
    Number(inputTokens) * pricing.input +
    Number(outputTokens) * pricing.output;

  return Number(total.toFixed(6));
}

