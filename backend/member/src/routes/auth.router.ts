import { Router } from "express";
import { isMember } from "../middleware/member.middleware";
import { getPresignedUrl, updateMember } from "../controllers/auth.controller";

const router = Router();

router.post("/presigned-url/:fileName", isMember, getPresignedUrl);
router.post("/update-member", isMember, updateMember);

export default router;
