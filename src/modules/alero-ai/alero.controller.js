import { generateAleroResponse } from "./alero.service.js";

export const chat = async (req, res, next) => {
  try {
    const result = await generateAleroResponse({
      user: req.user,
      message: req.body.message,
      conversationId: req.body?.conversationId || null,
    });

    res.status(200).json({
      assistant: "Alero",
      answer: result.aiResponse,
      conversationId : result.conversationId
    });
  } catch (err) {
    next(err);
  }
};
