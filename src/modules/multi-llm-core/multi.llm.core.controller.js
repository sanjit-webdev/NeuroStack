import { handleUploadFile, generateResponseService, getChatHistoryService } from "./multi.llm.core.service.js";

export const uploadFile = async (req, res) => {
    try {
        const result = await handleUploadFile(req.file, {
            userId: req.user.id, 
            conversationId: req.body.conversationId
        });

        return res.status(200).json({
            success: true,
            message: "Upload successful",
            data: {
                fileId: result.id
            }
        });
    } catch (error) {
        return res.status(500).json({ 
            success: false,
            message: "Internal server error during upload",
            errors: [error.message] 
        });
    }
};

export const chat = async (req, res, next) => {
  try {
    const result = await generateResponseService({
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
      assistant: "AMA",
      messages,
    });

  } catch (err) {
    next(err);
  }
};

