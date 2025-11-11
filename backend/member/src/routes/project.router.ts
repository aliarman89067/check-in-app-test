import { Router } from "express";
import { isMember } from "../middleware/member.middleware";
import {
  getProjectAnalytics,
  getProjects,
  updateProject,
  completeProject,
} from "../controllers/project.controller";

const router = Router();

router.get("/project-analytics/:organizationId", isMember, getProjectAnalytics);
router.get("/projects/:organizationId", isMember, getProjects);
router.put("/", isMember, updateProject);
router.put("/completed", isMember, completeProject);

export default router;
