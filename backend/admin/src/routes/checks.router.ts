import { Router } from "express";
import { isAdmin } from "../middlewares/admin.middleware";
import {
  getChecksSettings,
  setCheckInCheckOut,
  getChecksAnalytics,
  getChecksMonthlyAnalytics,
  getCheckAttendance,
} from "../controllers/checks.controller";

const router = Router();

router.post("/set-check-in-out", isAdmin, setCheckInCheckOut);
router.get("/get-settings/:organizationId", isAdmin, getChecksSettings);
router.get("/analytics-checkin/:organizationId", isAdmin, getChecksAnalytics);
router.get(
  "/monthly-analytics/:organizationId",
  isAdmin,
  getChecksMonthlyAnalytics
);
router.get("/check-attendance/:organizationId", isAdmin, getCheckAttendance)

export default router;
