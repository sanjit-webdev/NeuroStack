import { Router } from "express";
import { uploadFile, chat, getChatHistory } from "./alero.controller.js";
import { validateBody } from "../../middlewares/validate.js";
import { uploadSchema, chatSchema, chatListSchema } from "./alero.validation.js";
import { uploadGuard } from "./alero.upload.guard.js";
import {authenticate} from "../../middlewares/auth.middleware.js";
import { createRateLimiter } from "../../middlewares/rateLimiter.js";

const router = Router();

const aleroLimiter = createRateLimiter({ windowMs: 60_000, max: 50 });

router.post("/upload", aleroLimiter, authenticate, uploadGuard, validateBody(uploadSchema), uploadFile);
router.post("/chat", aleroLimiter, authenticate, validateBody(chatSchema), chat);
router.post("/chat/list", aleroLimiter, authenticate, validateBody(chatListSchema), getChatHistory);

export default router;
