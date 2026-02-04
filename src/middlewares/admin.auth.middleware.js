import ApiError from "../utils/ApiError.js";

/**
 * Admin Authenticate middleware
 * - Verifies x-admin-token
 */

export const adminAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.get('x-admin-token');

    if (!authHeader ) {
      throw new ApiError(401, "Authorization token missing");
    }

    if (req.baseUrl.includes("/admin") && authHeader === process.env.ADMIN_EXPORT_TOKEN) {
      return next(); 
    }

    throw new ApiError(401, "Invalid or expired token");
    
  } catch (err) {
    next(err);
  }
};