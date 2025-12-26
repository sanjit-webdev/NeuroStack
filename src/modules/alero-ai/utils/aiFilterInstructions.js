export const aiFilterInstructions = {
    safety: {
        key: "safety",
        config: {
            bannedKeywords: ["illegal", "exploit", "hack"],
            userFacingMessage: "This content violates safety policies.",
        },
        instruction: "Check if the input contains banned keywords. If unsafe, set isValid to false.",
        schema: {
            isValid: "boolean",
            validationMessage: "string | null (only if isValid is false)",
            word: "string | null (only if isValid is false)"
        }
    },
    voice: {
        key: "voice",
        config: {
            style: "friendly",
            tone: "informal"
        },
        instruction: "Rewrite the user message to match the specified style and tone.",
        schema: {
            safeMessage: "string (the rewritten text)"
        }
    },
    routing: {
        key: "routing",
        instruction: "Classify the request and pick the best model: GPT4, CLAUDE, or GEMINI.",
        schema: {
            modelRoute: "GPT4 | CLAUDE | GEMINI"
        }
    }
};
export function buildSystemPrompt(keys = ["safety", "voice", "routing"]) {
    return keys
        .map((key) => {
            const section = aiFilterInstructions[key];
            if (!section) return "";
            const { key: id, ...content } = section;
            const jsonInstructions = JSON.stringify(content, null, 2);

            return `### ${key.toUpperCase()} CONFIGURATION & INSTRUCTIONS:\n${jsonInstructions}`;
        })
        .join("\n\n");
}