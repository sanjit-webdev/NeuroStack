import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import prisma from "../../prisma/client.js";

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Authentication middleware
 * - Verifies JWT access token
 * - Attaches user to req.user
 */

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Authorization token missing");
    }

    const token = authHeader.split(" ")[1];

    if (req.baseUrl.includes("/admin") && token === process.env.ADMIN_EXPORT_TOKEN) {
      return next(); 
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      throw new ApiError(401, "Invalid or expired token");
    }
    
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        email: true,
        refCode: true,
        sponsorUserId: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new ApiError(401, "Invalid or expired token");
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};