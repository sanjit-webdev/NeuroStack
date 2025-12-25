import normalize from "../utils/response.normalizer.js";
import applyVoice from "../filters/voice.filter.js";
import applySafety from "../filters/safety.filter.js";

export function postProcessResponse(raw) {
  return [
    normalize,
    applyVoice,
    applySafety,
  ].reduce((output, fn) => fn(output), raw);
}
