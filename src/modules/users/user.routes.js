import { Router } from "express";
import { register,login } from "./user.controller.js";
import { registerSchema, loginSchema } from "./user.validation.js";
import { validateBody } from "../../middlewares/validate.js";

const router = Router();

router.post("/register", validateBody(registerSchema), register);
router.post("/login", validateBody(loginSchema), login);

export default router;
