"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
// Admin
router.post("/send-otp", auth_controller_1.sendOTP);
router.post("/sign-up", () => { });
router.post("/sign-in", auth_controller_1.login);
router.post("/reset-password", () => { });
router.post("/verify-email", auth_controller_1.verifyEmail);
router.post("/resend-otp", auth_controller_1.resendOTP);
// Member
router.post("/validate-member", auth_controller_1.validateMemberInvitation);
router.post("/send-member-otp", auth_controller_1.sendMemberOTP);
router.post("/send-member-join-otp", auth_controller_1.sendMemberJoinOTP);
router.post("/resend-member-otp", auth_controller_1.resendMemberOTP);
router.post("/verify-member-email", auth_controller_1.verifyMemberEmail);
router.post("/verify-member-join-email", auth_controller_1.verifyMemberJoinEmail);
// For Both
router.get("/get-session", auth_controller_1.getSession);
router.post("/logout", auth_controller_1.logout);
router.post("/forgot-password-otp", auth_controller_1.sendForgotPasswordOTP);
router.post("/verify-forgot-password-otp", auth_controller_1.verifyForgotPasswordOTP);
router.post("/forgot-password", auth_controller_1.setNewPassword);
exports.default = router;
