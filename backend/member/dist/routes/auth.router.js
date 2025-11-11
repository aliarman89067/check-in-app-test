"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const member_middleware_1 = require("../middleware/member.middleware");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
router.post("/presigned-url/:fileName", member_middleware_1.isMember, auth_controller_1.getPresignedUrl);
router.post("/update-member", member_middleware_1.isMember, auth_controller_1.updateMember);
exports.default = router;
