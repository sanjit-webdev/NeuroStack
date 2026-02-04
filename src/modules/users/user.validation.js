import Joi from "joi";

// Validation schema for register
export const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.empty": "Email is required",
    "string.email": "Email must be a valid email",
  }),

  password: Joi.string().min(6).required().messages({
    "string.empty": "Password is required",
    "string.min": "Password must be at least 6 characters",
  }),

  refCode: Joi.string().optional(),

  sponsor_code: Joi.string()
    .length(10)
    .pattern(/^ALR-[A-Z2-7]{6}$/) 
    .optional()
    .messages({
      "string.length": "Referral code must be exactly 10 characters long",
      "string.pattern.base": "Invalid referral code format. Example: ALR-B4X2YP",
    }),
});

// Validation schema for login
export const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.empty": "Email is required",
    "string.email": "Email must be a valid email",
  }),

  password: Joi.string().required().messages({
    "string.empty": "Password is required",
  }),
});

// Validation schema for refresh token
export const refreshSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    "string.empty": "Refresh token is required",
  }),
});

export const logoutSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    "string.empty": "Refresh token is required",
  }),
});
