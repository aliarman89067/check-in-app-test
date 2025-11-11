import { Router } from "express";
import { isMember } from "../middleware/member.middleware";
import {
  getOrganizations,
  getAnalyticsCount,
  getOrganization,
  getChatMembers,
  updateSocket,
} from "../controllers/organization.controller";

const router = Router();

router.get("/", isMember, getOrganizations);
router.get("/:organizationId", isMember, getOrganization);
router.get("/analytics-count/:organizationId", isMember, getAnalyticsCount);
router.get("/get-chat-members/:organizationId", isMember, getChatMembers);
router.post("/socket", isMember, updateSocket);

export default router;
