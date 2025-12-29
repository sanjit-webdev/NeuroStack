import rateLimit from "express-rate-limit";

/**
 * Creates a rate limiter middleware.
 * @param {number} windowMs - Time window in milliseconds
 * @param {number} max - Max requests per window
 */
export const createRateLimiter = ({ windowMs = 60_000, max = 10 }) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: "Too many requests, please try again later."
    }
  });
};
