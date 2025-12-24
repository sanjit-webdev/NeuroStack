import * as service from "./user.service.js";

export const register = async (req, res, next) => {
  try {
    const user = await service.registerUser(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};
