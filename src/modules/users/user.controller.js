import * as service from "./user.service.js";

export const register = async (req, res, next) => {
  try {
    const user = await service.registerUser(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    // Passes email and password from req.body to the service
    const result = await service.loginUser(req.body);
    res.status(200).json({ success: true, data : result });
  } catch (err) {
    next(err); 
  }
};
