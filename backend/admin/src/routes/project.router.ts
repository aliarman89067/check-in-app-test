import { Router } from "express";
import {
  createProject,
  deleteProjects,
  getProject,
  getProjects,
  updateProject,
  completeProject,
  reAssignProjects,
  getProjectsAnalytics,
  getProjectsMonthlyAnalytics,
} from "../controllers/project.controller";
import { isAdmin } from "../middlewares/admin.middleware";

const router = Router();

router.post("/", isAdmin, createProject);
router.get("/:projectId", getProject);
router.get("/projects/:organizationId", isAdmin, getProjects);
router.put("/", isAdmin, updateProject);
router.post("/delete", deleteProjects);
router.put("/re-assign", reAssignProjects);
router.put("/complete", completeProject);
router.get("/analytics-project/:organizationId", isAdmin, getProjectsAnalytics);
router.get(
  "/monthly-analytics/:organizationId",
  isAdmin,
  getProjectsMonthlyAnalytics
);

export default router;
