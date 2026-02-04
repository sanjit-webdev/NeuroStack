export const authorizeAdmin = (req, res, next) => {
  // Assumes 'authenticate' middleware attaches user to req.user
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ 
      error: "FORBIDDEN", 
      message: "Admin privileges required for this action." 
    });
  }
};