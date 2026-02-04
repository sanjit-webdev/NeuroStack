import { Router } from "express";
import { adminAuthenticate } from "../../middlewares/admin.auth.middleware.js";
import { exportGenealogyCsvController } from "../users/user.controller.js";

const router = Router();

/**
 * Route: GET /api/v1/admin/export/genealogy.csv
 * Security: Requires JWT Authentication
 */
router.get(
  "/export/genealogy.csv", 
  adminAuthenticate, 
  exportGenealogyCsvController
);

export default router;