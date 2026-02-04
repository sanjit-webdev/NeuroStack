import { Router } from "express";
import {
  register,
  login,
  refreshToken,
  logout
} from "./user.controller.js";
import { registerSchema, loginSchema, refreshSchema, logoutSchema } from "./user.validation.js";
import { validateBody } from "../../middlewares/validate.js";
import { createRateLimiter } from "../../middlewares/rateLimiter.js";
import { authenticate } from "../../middlewares/auth.middleware.js"; // Recommended: Auth middleware

const router = Router();

const authLimiter = createRateLimiter({ windowMs: 60_000, max: 5 });

// Auth
router.post("/register", authLimiter, validateBody(registerSchema), register);
router.post("/login", authLimiter, validateBody(loginSchema), login);

// Refresh access token
const refreshLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });
router.post("/refresh", refreshLimiter, validateBody(refreshSchema), refreshToken);

// Logout (revoke refresh token)
router.post("/logout", authLimiter, validateBody(logoutSchema), logout);

export default router;