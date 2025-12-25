import { Router } from "express";
import { chat } from "./alero.controller.js";
import { validateBody } from "../../middlewares/validate.js";
import { chatSchema } from "./alero.validation.js";
import auth from "../../middlewares/auth.middleware.js";

const router = Router();

router.post("/chat", auth, validateBody(chatSchema), chat);

export default router;
