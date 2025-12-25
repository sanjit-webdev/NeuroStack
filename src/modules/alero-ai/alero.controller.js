import { generateAleroResponse } from "./alero.orchestrator.js";

export const chat = async (req, res, next) => {
  try {
    const result = await generateAleroResponse({
      user: req.user,
      message: req.body.message,
      history: req.body.history || [],
    });

    res.status(200).json({
      assistant: "Alero",
      answer: result,
    });
  } catch (err) {
    next(err);
  }
};
