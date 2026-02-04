import { Router } from "express";
import { uploadFile, chat, getChatHistory } from "./multi.llm.core.controller.js";
import { validateBody } from "../../middlewares/validate.js";
import { uploadSchema, chatSchema, chatListSchema } from "./multi.llm.core.validation.js";
import { uploadGuard } from "./multi.llm.core.upload.guard.js";
import {authenticate} from "../../middlewares/auth.middleware.js";
import { createRateLimiter } from "../../middlewares/rateLimiter.js";

const router = Router();

const rateLimiter = createRateLimiter({ windowMs: 60_000, max: 50 });

router.post("/upload", rateLimiter, authenticate, uploadGuard, validateBody(uploadSchema), uploadFile);
router.post("/chat", rateLimiter, authenticate, validateBody(chatSchema), chat);
router.post("/chat/list", rateLimiter, authenticate, validateBody(chatListSchema), getChatHistory);

export default router;
