import normalize from "../utils/response.normalizer.js";
import applySafety from "../filters/safety.filter.js";

export function preProcessMessage(message) {
  return [normalize, applySafety].reduce(
    (output, fn) => fn(output),
    message
  );
}
