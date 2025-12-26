import ApiError from "../../../utils/ApiError.js";

const banned = ["illegal", "exploit", "hack"];

export default function applySafety(text) {
  for (const word of banned) {
    if (text.toLowerCase().includes(word)) {
      throw new ApiError(
        403,
        "I’m unable to assist with that request."
      );
    }
  }
  return text;
}