import { Router } from "express";
import { isMember } from "../middleware/member.middleware";
import {
  checkInOut,
  getCheck,
  getChecksAndAttendance,
  getAttendance,
  getChecks,
} from "../controllers/check.controller";

const router = Router();

router.post("/", isMember, checkInOut);
router.get("/:organizationId", isMember, getCheck);
router.get(
  "/check-attendance/:organizationId",
  isMember,
  getChecksAndAttendance
);
router.get("/attendance-analytics/:organizationId", isMember, getAttendance);
router.get("/check-analytics/:organizationId", isMember, getChecks);

export default router;
