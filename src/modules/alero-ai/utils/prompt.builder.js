import SYSTEM_PROMPT from "../prompt/system.prompt.js";

export const buildPrompt = ({ message, history }) => {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    ...history,
    { role: "user", content: message },
  ];
};
