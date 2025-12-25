import Joi from "joi";

export const chatSchema = Joi.object({
  message: Joi.string().min(1).required(),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid("user", "assistant").required(),
        content: Joi.string().required(),
      })
    )
    .optional(),
});
