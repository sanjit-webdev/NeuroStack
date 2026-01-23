import {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  exportGenealogyCsv
} from "./user.service.js";

export const register = async (req, res, next) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json(user); // Added 201 Created status
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: tokenInput } = req.body; // Renamed to avoid collision with function name
    const token = await refreshAccessToken(tokenInput);
    res.json(token);
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { refreshToken: tokenInput } = req.body;
    await logoutUser(tokenInput);
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
};

/**
 * Corrected CSV Export Controller
 */
export const exportGenealogyCsvController = async (req, res, next) => {
  try {
    const fileBuffer = await exportGenealogyCsv();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `genealogy_export_${timestamp}.csv`;
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    
    return res.status(200).send(fileBuffer);
  } catch (err) {
    next(err);
  }
};