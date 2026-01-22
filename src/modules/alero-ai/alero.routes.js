import { Router } from "express";
import { chat, getChatHistory } from "./alero.controller.js";
import { validateBody } from "../../middlewares/validate.js";
import { chatSchema, chatListSchema } from "./alero.validation.js";
import auth from "../../middlewares/auth.middleware.js";
import { createRateLimiter } from "../../middlewares/rateLimiter.js";

const router = Router();

const aleroLimiter = createRateLimiter({ windowMs: 60_000, max: 50 });
router.post("/chat", aleroLimiter, auth, validateBody(chatSchema), chat);
router.post("/chat/list", aleroLimiter, auth, validateBody(chatListSchema), getChatHistory);

export default router;
