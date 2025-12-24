import logger from "../config/logger.js";

export default (err, req, res, next) => {
  logger.error(err);

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
};
