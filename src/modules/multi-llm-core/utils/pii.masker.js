export function maskPII(text = "") {
  return text
    // Email
    .replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      "[EMAIL]"
    )
    // Phone
    .replace(
      /\b(\+?\d{1,3}[\s-]?)?\d{10}\b/g,
      "[PHONE]"
    )
    // Credit Card
    .replace(
      /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
      "[CARD]"
    );
}
