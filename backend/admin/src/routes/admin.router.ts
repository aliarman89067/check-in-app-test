import { Router } from "express";
import { isAdmin } from "../middlewares/admin.middleware";
import {
  createOrganization,
  deleteOrganization,
  getOrganizations,
  getPresignedUrl,
  updateOrganization,
  getOrganization,
  getOrganizationStates,
  updateSocket,
  getChatMembers,
  updateAdmin,
  allowAnyWhere,
  updateIPRules,
  IPSettings,
} from "../controllers/admin.controller";

const router = Router();

router.post("/", isAdmin, createOrganization);
router.get("/:organizationId", isAdmin, getOrganization);
router.get("/", isAdmin, getOrganizations);
router.post("/update-organization", isAdmin, updateOrganization);
router.delete("/:id", isAdmin, deleteOrganization);
router.get("/presigned-url/:fileName", isAdmin, getPresignedUrl);
router.get("/states/:organizationId", isAdmin, getOrganizationStates);
router.get("/get-chat-members/:organizationId", isAdmin, getChatMembers);
router.post("/socket", isAdmin, updateSocket);
router.post("/update-admin", isAdmin, updateAdmin);
router.post("/allow-anywhere", isAdmin, allowAnyWhere);
router.post("/ip-rules", isAdmin, updateIPRules);
router.get("/ip-settings/:organizationId", isAdmin, IPSettings);

export default router;
