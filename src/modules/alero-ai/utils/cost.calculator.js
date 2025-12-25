const MODEL_PRICING = {
  openai: { input: 0.000005, output: 0.000015 },
  claude: { input: 0.000008, output: 0.000024 },
  gemini: { input: 0.0000025, output: 0.0000075 },
};

export function calculateCost({ model, inputTokens, outputTokens }) {
  const pricing = MODEL_PRICING[model];
  if (!pricing) return 0;

  return Number(
    (
      inputTokens * pricing.input +
      outputTokens * pricing.output
    ).toFixed(6)
  );
}
