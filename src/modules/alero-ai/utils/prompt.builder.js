export const buildPrompt = ({ message, history }) => {
  return [
    ...history,
    { role: "user", content: message },
  ];
};
