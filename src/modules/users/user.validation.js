export const validateRegister = (req, res, next) => {
  const { email, password, refCode } = req.body;

  if (!email || !password || !refCode) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  next();
};
