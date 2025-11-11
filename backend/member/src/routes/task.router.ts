import { Router } from "express";
import { isMember } from "../middleware/member.middleware";
import {
  createTask,
  deleteTask,
  getTasks,
  updateTask,
} from "../controllers/task.controller";

const router = Router();

router.get("/:organizationId", isMember, getTasks);
router.post("/", isMember, createTask);
router.put("/complete", isMember, updateTask);
router.delete("/:taskId", isMember, deleteTask);

export default router;
