import Joi from "joi";

export const uploadSchema = Joi.object({
  conversationId: Joi.string().min(1).required(),
});

export const chatSchema = Joi.object({
  message: Joi.string().min(1).required(),
  conversationId : Joi.string().min(1).optional(),
});

export const chatListSchema = Joi.object({
  conversationId : Joi.string().min(1).required(),
});
