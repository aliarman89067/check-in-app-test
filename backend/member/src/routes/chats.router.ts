import { Router } from "express";
import { isMember } from "../middleware/member.middleware";
import {
  deleteForMe,
  getChats,
  getPresignedUrl,
  deleteAllChats,
} from "../controllers/chats.controller";

const router = Router();

router.get("/:memberId/:organizationId/:isAdmin", isMember, getChats);
router.post("/presigned-urls", isMember, getPresignedUrl);
router.put("/delete-for-me", isMember, deleteForMe);
router.delete(
  "/delete-all-chats/:memberId/:organizationId/:isAdmin",
  isMember,
  deleteAllChats
);

export default router;
