import { generateAleroResponse, getChatHistoryService } from "./alero.service.js";

export const chat = async (req, res, next) => {
  try {
    const result = await generateAleroResponse({
      user: req.user,
      message: req.body.message,
      conversationId: req.body?.conversationId || null,
    });

    res.status(200).json({
      assistant: "AMA Assistant",
      answer: result.aiResponse,
      conversationId : result.conversationId
    });
  } catch (err) {
    next(err);
  }
};

export const getChatHistory = async (req, res, next) => {
  try {
    const { conversationId } = req.body;

    const { messages } = await getChatHistoryService({
      user: req.user,
      conversationId,
    });

    res.status(200).json({
      assistant: "Alero",
      messages,
    });

  } catch (err) {
    next(err);
  }
};

