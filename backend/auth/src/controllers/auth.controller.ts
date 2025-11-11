import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { CustomErrors } from "../utils/errors";
import { prisma } from "../utils/prisma";
import { sendMail } from "../utils/nodemailer";
import bcrypt from "bcryptjs";
import {
  checkOTP,
  checkSignInPermissions,
  checkSignupPermissions,
} from "../utils/auth-verification";
import { generateAndSetCookie, getCookieData } from "../utils/cookies";

// Signup Admin
export const sendOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Request Body
    const { name, email } = req.body;
    // Check and add user tries count in redis
    const existingUser = await prisma.admin.findFirst({
      where: {
        email,
      },
    });
    if (existingUser) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "Email already used. Please use another email!",
        })
      );
      return;
    }
    await checkSignupPermissions(email, next);
    // Create OTP
    const otp = crypto.randomInt(1000, 9999).toString();
    await checkOTP(email, next);
    // Create OTP Document in Database
    await prisma.otpVerification.create({
      data: {
        email,
        otp,
        expiry: Date.now() + 1000 * 60 * 20,
        isExpired: false,
        isCorrect: false,
      },
    });
    // Send OTP
    await sendMail({
      name,
      emailTo: email,
      otp,
      subject: "Your Verification Code",
      template: "OTP_EMAIL_VERIFICATION",
    });
    res.send({ success: true });
  } catch (error) {
    next(error);
  }
};

// Resend OTP
export const resendOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, name } = req.body;
    // Check OTP permissions
    await checkOTP(email, next);
    // Create OTP
    const otp = crypto.randomInt(1000, 9999).toString();
    // Create OTP Document in Database
    await prisma.otpVerification.create({
      data: {
        email,
        otp,
        expiry: Date.now() + 1000 * 60 * 20,
        isExpired: false,
        isCorrect: false,
      },
    });
    // Send OTP
    await sendMail({
      name,
      emailTo: email,
      otp,
      subject: "Your Verification Code",
      template: "OTP_EMAIL_VERIFICATION",
    });
    res.send({ success: true });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

//Verify Email
export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, otp, name, password } = req.body;

    const existingUser = await prisma.admin.findFirst({
      where: {
        email,
      },
    });
    if (existingUser) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "Email already used. Please use another email!",
        })
      );
      return;
    }
    const otpVerification = await prisma.otpVerification.findFirst({
      where: {
        email,
        otp,
        isExpired: false,
        isCorrect: false,
      },
    });
    if (!otpVerification) {
      next(new CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
      return;
    }
    const now = Date.now();
    if (otpVerification.expiry <= now) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 401,
          message: "OTP expired. Please resend new OTP!",
        })
      );
      return;
    }
    if (otpVerification.otp !== otp) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 401,
          message: "Invalid OTP!",
        })
      );
      return;
    }
    // Create admin doc
    const hashPass = await bcrypt.hash(password, 10);
    const admin = await prisma.admin.create({
      data: {
        name,
        email,
        socketId: "",
        password: hashPass,
        oauth: false,
      },
    });
    await prisma.otpVerification.update({
      where: {
        id: otpVerification.id,
      },
      data: {
        isCorrect: true,
        isExpired: true,
      },
    });
    generateAndSetCookie({
      cookieName: "check-in-access-token",
      data: { id: admin.id, email: admin.email, role: "admin" },
      expiry: "1d",
      res,
      secret: process.env.ACCESS_TOKEN_SECRET!,
    });
    generateAndSetCookie({
      cookieName: "check-in-refresh-token",
      data: { id: admin.id, email: admin.email, role: "admin" },
      expiry: "7d",
      res,
      secret: process.env.REFRESH_TOKEN_SECRET!,
    });
    const data = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      image: admin.image,
      role: "admin",
      createdAt: admin.createdAt,
    };
    res.status(201).json({ message: "Admin created successfully.", data });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// Get Sessions
export const getSession = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies["check-in-access-token"];
    if (!token) {
      next(
        new CustomErrors({ statusCode: 400, message: "Token not provided!" })
      );
    }
    const cookieData = getCookieData({
      token,
      secret: process.env.ACCESS_TOKEN_SECRET!,
    });
    let account;
    let organization = null;
    if (cookieData.role === "admin") {
      account = await prisma.admin.findUnique({
        where: {
          id: cookieData.id,
        },
      });
    } else {
      account = await prisma.member.findUnique({
        where: {
          id: cookieData.id,
        },
      });
      const memberOrganization = await prisma.memberOrganization.findFirst({
        where: {
          memberId: cookieData.id,
        },
        include: {
          organization: {
            select: {
              id: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      });
      organization = memberOrganization?.organization;
    }
    if (!account) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: `${cookieData.role} not found!`,
        })
      );
      return;
    }
    const data = {
      id: account.id,
      name: account.name,
      email: account.email,
      image: account.image,
      role: cookieData.role,
      createdAt: account.createdAt,
    };

    res.status(201).json({
      message: `${cookieData.role} session is exist and valid`,
      data,
      organization,
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// Login Admin/Member
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, password } = req.body;
    await checkSignInPermissions(email, next);
    if (!email || !password) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "All fields are required!",
        })
      );
      return;
    }
    let account;
    let role = "";
    account = await prisma.admin.findFirst({
      where: {
        email,
      },
    });
    role = "admin";
    if (!account) {
      account = await prisma.member.findFirst({
        where: {
          email,
        },
      });
      role = "member";
    }
    if (!account) {
      next(
        new CustomErrors({
          statusCode: 401,
          message: "Invalid email or password!",
        })
      );
      return;
    }
    const passOk = await bcrypt.compare(password, account.password!);
    if (!passOk) {
      next(
        new CustomErrors({
          statusCode: 401,
          message: "Invalid email or password!",
        })
      );
      return;
    }
    generateAndSetCookie({
      cookieName: "check-in-access-token",
      data: { id: account.id, email: account.email, role },
      expiry: "1d",
      res,
      secret: process.env.ACCESS_TOKEN_SECRET!,
    });
    generateAndSetCookie({
      cookieName: "check-in-refresh-token",
      data: { id: account.id, email: account.email, role },
      expiry: "7d",
      res,
      secret: process.env.REFRESH_TOKEN_SECRET!,
    });
    const data = {
      id: account.id,
      name: account.name,
      email: account.email,
      image: account.image,
      role,
      createdAt: account.createdAt,
    };
    res.status(201).json({ message: `${role} logged in successfully.`, data });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// Logout
export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    res.clearCookie("check-in-access-token");
    res.clearCookie("check-in-refresh-token");
    res.status(200).json({ success: true });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// Send forgot password OTP
export const sendForgotPasswordOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email } = req.body;
    if (!email) {
      next(
        new CustomErrors({ statusCode: 404, message: "Email is required!" })
      );
      return;
    }
    let account;
    account = await prisma.admin.findFirst({
      where: {
        email,
      },
    });
    if (!account) {
      account = await prisma.member.findFirst({
        where: {
          email,
        },
      });
    }
    if (!account) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "No user found associated with this email address.",
        })
      );
      return;
    }
    // Create OTP
    const otp = crypto.randomInt(1000, 9999).toString();
    await checkOTP(email, next);
    await prisma.otpVerification.create({
      data: {
        email,
        otp,
        expiry: Date.now() + 1000 * 60 * 20,
        isExpired: false,
        isCorrect: false,
      },
    });
    // Send OTP
    await sendMail({
      name: account.name,
      emailTo: email,
      otp,
      subject: "Reset Your Password",
      template: "RESET_PASSWORD",
    });
    res.send({ success: true });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// Verify Forgot Password OTP
export const verifyForgotPasswordOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "All field are required!",
        })
      );
      return;
    }
    const otpVerification = await prisma.otpVerification.findFirst({
      where: {
        email,
        otp,
        isExpired: false,
        isCorrect: false,
      },
    });
    if (!otpVerification) {
      next(new CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
      return;
    }
    const now = Date.now();
    if (otpVerification.expiry <= now) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 401,
          message: "OTP expired. Please resend new OTP!",
        })
      );
      return;
    }
    if (otpVerification.otp !== otp) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 401,
          message: "Invalid OTP!",
        })
      );
      return;
    }
    await prisma.otpVerification.update({
      where: {
        id: otpVerification.id,
      },
      data: {
        isExpired: true,
        isCorrect: true,
      },
    });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

// Set new password and check OTP validation
export const setNewPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { otp, password, email } = req.body;
    if (!otp || !password || !email) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "All fields are required!",
        })
      );
      return;
    }
    // Checks Account
    let role: "admin" | "member" = "admin";
    let account;
    account = await prisma.admin.findFirst({
      where: {
        email,
      },
    });
    role = "admin";
    if (!account) {
      account = await prisma.member.findFirst({
        where: {
          email,
        },
      });
      role = "member";
    }
    if (!account) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "No user found associated with this email address.",
        })
      );
      return;
    }

    const existingOtpVerification = await prisma.otpVerification.findFirst({
      where: {
        email,
        otp,
        isExpired: true,
        isCorrect: true,
      },
    });
    if (!existingOtpVerification) {
      next(
        new CustomErrors({
          statusCode: 404,
          message:
            "Unverfied user. Please first verify yourself by OTP verification.",
        })
      );
      return;
    }
    const now = Date.now();
    if (existingOtpVerification.expiry <= now) {
      next(
        new CustomErrors({
          statusCode: 404,
          message:
            "Session expired. Please resend OTP and set your new password under 20 minutes.",
        })
      );
      return;
    }
    const hashPass = await bcrypt.hash(password, 10);
    if (role === "admin") {
      await prisma.admin.update({
        where: {
          email,
        },
        data: {
          password: hashPass,
        },
      });
    } else if (role === "member") {
      await prisma.member.update({
        where: {
          email,
        },
        data: {
          password: hashPass,
        },
      });
    }
    res
      .status(200)
      .json({ success: true, message: "Password change successfully" });
  } catch (error) {
    console.log(error);
    next(error);
  }
};
// Validate member invitation
export const validateMemberInvitation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { invitationId, organizationId, memberEmail } = req.body;
    const existingInvitation = await prisma.memberInvitation.findUnique({
      where: {
        id: invitationId,
        memberEmail: memberEmail,
        organizationId: organizationId,
      },
    });
    if (!existingInvitation) {
      res.status(400).json({
        message:
          "Invitation not found. Please contact your company administrator!",
        code: "NOT_FOUND",
        success: false,
      });
      return;
    }
    const now = Date.now();
    if (existingInvitation!.expiry <= now) {
      res.status(400).json({
        message:
          "This invitation has expired. Please contact your administrator to request a new invitation.",
        code: "EXPIRED",
        success: false,
      });
      return;
    }
    /*
      1. Check if member is already in database
      2. If already exist then return some STATUS
    */
    const existingMember = await prisma.member.findFirst({
      where: {
        email: memberEmail,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });
    if (existingMember) {
      const organization = await prisma.organization.findUnique({
        where: {
          id: organizationId,
        },
        select: {
          id: true,
          name: true,
          imageUrl: true,
        },
      });
      if (!organization) {
        return next(
          new CustomErrors({
            statusCode: 404,
            message: "Organization not found.",
          })
        );
      }
      return res.status(200).json({
        status: "JOIN_ORGANIZATION",
        success: true,
        message: "Validation successfull,",
        organization,
        member: existingMember,
      });
    } else {
      return res.status(200).json({
        status: "CREATE_ACCOUNT",
        success: true,
        message: "Validation successfull,",
      });
    }
  } catch (error) {
    next(error);
  }
};

// Send member OTP
export const sendMemberOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, email, password, organizationId, invitationId } = req.body;
    if (!name || !email || !password || !organizationId || !invitationId) {
      next(
        new CustomErrors({
          statusCode: 400,
          message: "All fields are required",
        })
      );
    }
    await checkSignupPermissions(email, next);

    const invitation = await prisma.memberInvitation.findUnique({
      where: {
        id: invitationId,
        organizationId: organizationId,
        memberEmail: email,
      },
    });

    if (!invitation) {
      next(
        new CustomErrors({
          statusCode: 404,
          message:
            "Invitation not found. Please contact your company administrator to send invitation again!",
        })
      );
    }

    // Create OTP
    const otp = crypto.randomInt(1000, 9999).toString();
    await checkOTP(email, next);
    // Create OTP Document in Database
    await prisma.otpVerification.create({
      data: {
        email,
        otp,
        expiry: Date.now() + 1000 * 60 * 20,
        isExpired: false,
        isCorrect: false,
      },
    });
    // Send OTP
    await sendMail({
      name,
      emailTo: email,
      otp,
      subject: "Your Member Verification Code",
      template: "OTP_EMAIL_VERIFICATION",
    });
    res.send({ success: true });
  } catch (error) {
    next(error);
  }
};

// Send member join OTP
export const sendMemberJoinOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, email, organizationId, invitationId } = req.body;
    if (!name || !email || !organizationId || !invitationId) {
      next(
        new CustomErrors({
          statusCode: 400,
          message: "All fields are required",
        })
      );
    }
    await checkSignupPermissions(email, next);

    const invitation = await prisma.memberInvitation.findUnique({
      where: {
        id: invitationId,
        organizationId: organizationId,
        memberEmail: email,
      },
    });

    if (!invitation) {
      next(
        new CustomErrors({
          statusCode: 404,
          message:
            "Invitation not found. Please contact your company administrator to send invitation again!",
        })
      );
    }

    // Create OTP
    const otp = crypto.randomInt(1000, 9999).toString();
    await checkOTP(email, next);
    // Create OTP Document in Database
    await prisma.otpVerification.create({
      data: {
        email,
        otp,
        expiry: Date.now() + 1000 * 60 * 20,
        isExpired: false,
        isCorrect: false,
      },
    });
    // Send OTP
    await sendMail({
      name,
      emailTo: email,
      otp,
      subject: "Your Member Verification Code",
      template: "OTP_EMAIL_VERIFICATION",
    });
    res.send({ success: true });
  } catch (error) {
    next(error);
  }
};

// Resend member OTP
export const resendMemberOTP = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { email, name } = req.body;
    if (!email || !name) {
      next(
        new CustomErrors({
          statusCode: 400,
          message: "All fields are required!",
        })
      );
      return;
    }

    await checkOTP(email, next);

    const otp = crypto.randomInt(1000, 9999).toString();

    await prisma.otpVerification.create({
      data: {
        email,
        otp,
        expiry: Date.now() + 1000 * 60 * 20,
        isExpired: false,
        isCorrect: false,
      },
    });

    await sendMail({
      name,
      emailTo: email,
      otp,
      subject: "Your Verification Code",
      template: "OTP_EMAIL_VERIFICATION",
    });
    res.send({ success: true });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

// Verify member email
export const verifyMemberEmail = async (
  req: Request,
  res: Response,
  next: Function
) => {
  try {
    const { organizationId, invitationId, name, email, password, otp } =
      req.body;
    if (
      !organizationId ||
      !invitationId ||
      !name ||
      !email ||
      !password ||
      !otp
    ) {
      next(
        new CustomErrors({
          statusCode: 400,
          message: "All fields are required!",
        })
      );
      return;
    }
    const existingMember = await prisma.member.findFirst({
      where: {
        email,
      },
    });
    if (existingMember) {
      next(
        new CustomErrors({
          statusCode: 409,
          message: "An account is already created with this emai!",
        })
      );
      return;
    }
    const invitation = await prisma.memberInvitation.findUnique({
      where: {
        id: invitationId,
        organizationId,
        memberEmail: email,
      },
    });
    if (!invitation) {
      next(
        new CustomErrors({
          statusCode: 404,
          message:
            "Invitation not found. Please contact your company administrator!",
        })
      );
      return;
    }
    const now = Date.now();
    if (invitation.expiry <= now) {
      next(
        new CustomErrors({
          statusCode: 410,
          message:
            "Invitation expired. Please contact your company administrator to resend invitation link!",
        })
      );
      return;
    }
    const otpVerification = await prisma.otpVerification.findFirst({
      where: {
        email,
        otp,
        isExpired: false,
        isCorrect: false,
      },
    });
    if (!otpVerification) {
      next(new CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
      return;
    }
    if (otpVerification.expiry <= now) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 410,
          message: "OTP expired. Please resend new OTP!",
        })
      );
      return;
    }
    if (otpVerification.otp !== otp) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 400,
          message: "Invalid OTP!",
        })
      );
      return;
    }
    // Create member doc
    const hashPass = await bcrypt.hash(password, 10);
    const member = await prisma.member.create({
      data: {
        name,
        email,
        socketId: "",
        password: hashPass,
      },
    });
    await prisma.memberInfo.create({
      data: {
        memberId: member.id,
        organizationId,
        designation: invitation.designation,
      },
    });
    await prisma.memberOrganization.create({
      data: {
        organizationId,
        memberId: member.id,
      },
    });
    await prisma.otpVerification.update({
      where: {
        id: otpVerification.id,
      },
      data: {
        isCorrect: true,
        isExpired: true,
      },
    });
    await prisma.memberPending.updateMany({
      where: {
        email,
      },
      data: {
        status: "accepted",
      },
    });
    generateAndSetCookie({
      cookieName: "check-in-access-token",
      data: { id: member.id, email: member.email, role: "member" },
      expiry: "1d",
      res,
      secret: process.env.ACCESS_TOKEN_SECRET!,
    });
    generateAndSetCookie({
      cookieName: "check-in-refresh-token",
      data: { id: member.id, email: member.email, role: "member" },
      expiry: "7d",
      res,
      secret: process.env.REFRESH_TOKEN_SECRET!,
    });
    const data = {
      id: member.id,
      name: member.name,
      email: member.email,
      image: member.image,
      role: "member",
      createdAt: member.createdAt,
    };
    res.status(201).json({ message: "Member created successfully.", data });
  } catch (error) {
    next(error);
  }
};

// Verify member join email
export const verifyMemberJoinEmail = async (
  req: Request,
  res: Response,
  next: Function
) => {
  try {
    const { organizationId, invitationId, name, email, otp, memberId } =
      req.body;
    if (!organizationId || !invitationId || !name || !email || !otp) {
      next(
        new CustomErrors({
          statusCode: 400,
          message: "All fields are required!",
        })
      );
      return;
    }
    const existingMember = await prisma.member.findFirst({
      where: {
        email,
      },
    });
    if (!existingMember) {
      next(
        new CustomErrors({
          statusCode: 404,
          message: "Unauthorized user!",
        })
      );
      return;
    }
    const invitation = await prisma.memberInvitation.findUnique({
      where: {
        id: invitationId,
        organizationId,
        memberEmail: email,
      },
    });
    if (!invitation) {
      next(
        new CustomErrors({
          statusCode: 404,
          message:
            "Invitation not found. Please contact your company administrator!",
        })
      );
      return;
    }
    const now = Date.now();
    if (invitation.expiry <= now) {
      next(
        new CustomErrors({
          statusCode: 410,
          message:
            "Invitation expired. Please contact your company administrator to resend invitation link!",
        })
      );
      return;
    }
    const otpVerification = await prisma.otpVerification.findFirst({
      where: {
        email,
        otp,
        isExpired: false,
        isCorrect: false,
      },
    });
    if (!otpVerification) {
      next(new CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
      return;
    }
    if (otpVerification.expiry <= now) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 410,
          message: "OTP expired. Please resend new OTP!",
        })
      );
      return;
    }
    if (otpVerification.otp !== otp) {
      await prisma.otpVerification.update({
        where: {
          id: otpVerification.id,
        },
        data: {
          isExpired: true,
        },
      });
      next(
        new CustomErrors({
          statusCode: 400,
          message: "Invalid OTP!",
        })
      );
      return;
    }
    await prisma.memberOrganization.create({
      data: {
        organizationId,
        memberId,
      },
    });
    await prisma.otpVerification.update({
      where: {
        id: otpVerification.id,
      },
      data: {
        isCorrect: true,
        isExpired: true,
      },
    });
    await prisma.memberPending.updateMany({
      where: {
        email,
      },
      data: {
        status: "accepted",
      },
    });
    await prisma.memberInfo.create({
      data: {
        memberId: existingMember.id,
        organizationId,
        designation: invitation.designation,
      },
    });
    generateAndSetCookie({
      cookieName: "check-in-access-token",
      data: {
        id: existingMember.id,
        email: existingMember.email,
        role: "member",
      },
      expiry: "1d",
      res,
      secret: process.env.ACCESS_TOKEN_SECRET!,
    });
    generateAndSetCookie({
      cookieName: "check-in-refresh-token",
      data: {
        id: existingMember.id,
        email: existingMember.email,
        role: "member",
      },
      expiry: "7d",
      res,
      secret: process.env.REFRESH_TOKEN_SECRET!,
    });
    const data = {
      id: existingMember.id,
      name: existingMember.name,
      email: existingMember.email,
      image: existingMember.image,
      role: "member",
      createdAt: existingMember.createdAt,
    };
    res
      .status(201)
      .json({ message: "Member joined successfully.", success: true, data });
  } catch (error) {
    next(error);
  }
};
