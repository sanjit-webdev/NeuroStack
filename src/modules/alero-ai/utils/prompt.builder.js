export const buildPrompt = ({ message, history }) => {
  return JSON.stringify(
    [
      ...history,
      { role: "user", content: message },
    ],
    null,
    2
  );
};
