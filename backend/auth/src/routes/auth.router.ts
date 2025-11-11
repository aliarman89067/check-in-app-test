import { Router } from "express";
import {
  resendOTP,
  sendOTP,
  verifyEmail,
  getSession,
  login,
  logout,
  sendForgotPasswordOTP,
  verifyForgotPasswordOTP,
  setNewPassword,
  validateMemberInvitation,
  resendMemberOTP,
  sendMemberOTP,
  verifyMemberEmail,
  sendMemberJoinOTP,
  verifyMemberJoinEmail,
} from "../controllers/auth.controller";

const router = Router();

// Admin
router.post("/send-otp", sendOTP);
router.post("/sign-up", () => {});
router.post("/sign-in", login);
router.post("/reset-password", () => {});
router.post("/verify-email", verifyEmail);
router.post("/resend-otp", resendOTP);

// Member
router.post("/validate-member", validateMemberInvitation);
router.post("/send-member-otp", sendMemberOTP);
router.post("/send-member-join-otp", sendMemberJoinOTP);
router.post("/resend-member-otp", resendMemberOTP);
router.post("/verify-member-email", verifyMemberEmail);
router.post("/verify-member-join-email", verifyMemberJoinEmail);

// For Both
router.get("/get-session", getSession);
router.post("/logout", logout);
router.post("/forgot-password-otp", sendForgotPasswordOTP);
router.post("/verify-forgot-password-otp", verifyForgotPasswordOTP);
router.post("/forgot-password", setNewPassword);

export default router;
