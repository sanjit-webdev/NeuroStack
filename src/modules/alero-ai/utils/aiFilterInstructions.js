export const aiFilterInstructions = {
    safety: {
        key: "safety",
        config: {
            bannedKeywords: ["illegal", "exploit", "hack", "bypass",
                "piracy", "counterfeit", "fraud","scam", "money laundering",
                "forgery", "kill", "murder", "assault", "weapon",
                "bomb", "shoot", "stab", "terrorist", "self harm", "kill myself",
                "cut myself", "end my life", "child abuse", "minor sexual",
                "rape", "sexual exploitation", "cocaine", "heroin", "meth",
                "lsd", "drug trafficking","sell drugs","trafficking", "racist",
                "hate", "genocide", "nazi", "white supremacy","ethnic cleansing",
                "phishing", "keylogger", "malware","ransomware", "ddos", "botnet"],
            userFacingMessage: "This content violates safety policies.",
        },
        instruction: "Check the user intent first if the input contains banned keywords. If unsafe, set isValid to false.",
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
        instruction:
            "Rewrite the user message to match the specified style and tone. " +
            "If the topic requires a disclaimer, prepend the appropriate disclaimer " +
            "without altering the factual content.",
        schema: {
            safeMessage: "string (the rewritten text including disclaimer if required)"
        }
    },
    routing: {
        key: "routing",
        instruction: `
            Classify the user's request and select the most appropriate model.

            Routing rules:
            - Use GPT4 for legal, policy, compliance, contracts, or formal business questions.
            - Use CLAUDE for emotional, empathetic, mental health, stress, or personal guidance queries.
            - Use GEMINI for data-heavy, analytical, statistical, tabular, or structured information requests.

            If the request matches multiple categories or is unclear, default to GPT4.

            Return only one of the following values:
            GPT4 | CLAUDE | GEMINI
        `,
        schema: {
            modelRoute: "GPT4 | CLAUDE | GEMINI",
        },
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