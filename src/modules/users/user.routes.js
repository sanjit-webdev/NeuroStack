import { Router } from "express";
import {
  register,
  login,
  refreshToken,
  logout,
} from "./user.controller.js";
import { registerSchema, loginSchema, refreshSchema } from "./user.validation.js";
import { validateBody } from "../../middlewares/validate.js";

const router = Router();

// Auth
router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);

// Refresh access token
router.post("/refresh", validateBody(refreshSchema), refreshToken);

// Logout (revoke refresh token)
router.post("/logout", logout);

export default router;
