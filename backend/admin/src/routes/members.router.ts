import { Router } from "express";
import { isAdmin } from "../middlewares/admin.middleware";
import {
  getMembers,
  addLeave,
  getLeave,
  updateLeave,
  removeLeave,
  removePendingMember,
  addMembers,
  getPendingMembers,
  deletePendingMember,
  resendInvitation,
} from "../controllers/members.controller";

const router = Router();

router.get("/:organizationId", isAdmin, getMembers);
router.post("/leave", isAdmin, addLeave);
router.get("/leave/:memberId", isAdmin, getLeave);
router.put("/leave-update", isAdmin, updateLeave);
router.post("/leave-remove", isAdmin, removeLeave);
router.delete("/:memberId/:organizationId", isAdmin, removePendingMember);
router.post("/add-members", isAdmin, addMembers);
router.get("/pending-members/:organizationId", isAdmin, getPendingMembers);
router.delete(
  "/delete-pending/:email/:organizationId",
  isAdmin,
  deletePendingMember
);
router.post("/resend-invitation", isAdmin, resendInvitation);

export default router;
