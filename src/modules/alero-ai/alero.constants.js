export const ROUTES = {
  CHATGPT: "CHATGPT",
  CLAUDE: "CLAUDE",
  GEMINI: "GEMINI",
};

export const MODELS = {
  [ROUTES.CHATGPT]: {
    MAIN: "gpt-5.2",        // High-reasoning flagship
    MINI: "gpt-4.1-mini",   // High-speed, low-cost
  },
  [ROUTES.CLAUDE]: {
    MAIN: "claude-sonnet-4-5-20250929",
    MINI: "claude-haiku-4-5-20251001"
  },
  [ROUTES.GEMINI]: {
    MAIN: "gemini-3-pro",   // Best for massive context (2M+ tokens)
    MINI: "gemini-3-flash", // Best for real-time agentic loops
  }
};

export const USER_TIER = {
  FREE: "free",
  PRO: "pro",
};

export const DEFAULT_PROVIDER = ROUTES.CHATGPT;
export const MODEL_TYPE = {
  MAIN: "MAIN",
  MINI: "MINI",
}