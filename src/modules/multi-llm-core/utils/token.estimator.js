const AVG_CHARS_PER_TOKEN = 4;

export function estimateTokensFromText(text = "") {
  return Math.ceil(text.length / AVG_CHARS_PER_TOKEN);
}

export function estimateTotalTokens({ prompt, response }) {
  return {
    promptTokens: estimateTokensFromText(prompt),
    responseTokens: estimateTokensFromText(response),
    totalTokens:
      estimateTokensFromText(prompt) +
      estimateTokensFromText(response),
  };
}
