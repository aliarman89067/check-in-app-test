import { Router } from "express";
import { isAdmin } from "../middlewares/admin.middleware";
import {
  getChats,
  getPresignedUrl,
  deleteForMe,
  deleteAllChats,
  getRecentChats,
} from "../controllers/chats.controller";

const router = Router();

router.get("/:memberId/:organizationId", isAdmin, getChats);
router.post("/presigned-urls", isAdmin, getPresignedUrl);
router.put("/delete-for-me", isAdmin, deleteForMe);
router.delete(
  "/delete-all-chats/:memberId/:organizationId",
  isAdmin,
  deleteAllChats
);
router.get("/recents/chats/:organizationId", isAdmin, getRecentChats);

export default router;
