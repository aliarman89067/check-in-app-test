"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyMemberJoinEmail = exports.verifyMemberEmail = exports.resendMemberOTP = exports.sendMemberJoinOTP = exports.sendMemberOTP = exports.validateMemberInvitation = exports.setNewPassword = exports.verifyForgotPasswordOTP = exports.sendForgotPasswordOTP = exports.logout = exports.login = exports.getSession = exports.verifyEmail = exports.resendOTP = exports.sendOTP = void 0;
const crypto_1 = __importDefault(require("crypto"));
const errors_1 = require("../utils/errors");
const prisma_1 = require("../utils/prisma");
const nodemailer_1 = require("../utils/nodemailer");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const auth_verification_1 = require("../utils/auth-verification");
const cookies_1 = require("../utils/cookies");
// Signup Admin
const sendOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Request Body
        const { name, email } = req.body;
        // Check and add user tries count in redis
        const existingUser = yield prisma_1.prisma.admin.findFirst({
            where: {
                email,
            },
        });
        if (existingUser) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Email already used. Please use another email!",
            }));
            return;
        }
        yield (0, auth_verification_1.checkSignupPermissions)(email, next);
        // Create OTP
        const otp = crypto_1.default.randomInt(1000, 9999).toString();
        yield (0, auth_verification_1.checkOTP)(email, next);
        // Create OTP Document in Database
        yield prisma_1.prisma.otpVerification.create({
            data: {
                email,
                otp,
                expiry: Date.now() + 1000 * 60 * 20,
                isExpired: false,
                isCorrect: false,
            },
        });
        // Send OTP
        yield (0, nodemailer_1.sendMail)({
            name,
            emailTo: email,
            otp,
            subject: "Your Verification Code",
            template: "OTP_EMAIL_VERIFICATION",
        });
        res.send({ success: true });
    }
    catch (error) {
        next(error);
    }
});
exports.sendOTP = sendOTP;
// Resend OTP
const resendOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, name } = req.body;
        // Check OTP permissions
        yield (0, auth_verification_1.checkOTP)(email, next);
        // Create OTP
        const otp = crypto_1.default.randomInt(1000, 9999).toString();
        // Create OTP Document in Database
        yield prisma_1.prisma.otpVerification.create({
            data: {
                email,
                otp,
                expiry: Date.now() + 1000 * 60 * 20,
                isExpired: false,
                isCorrect: false,
            },
        });
        // Send OTP
        yield (0, nodemailer_1.sendMail)({
            name,
            emailTo: email,
            otp,
            subject: "Your Verification Code",
            template: "OTP_EMAIL_VERIFICATION",
        });
        res.send({ success: true });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.resendOTP = resendOTP;
//Verify Email
const verifyEmail = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, otp, name, password } = req.body;
        const existingUser = yield prisma_1.prisma.admin.findFirst({
            where: {
                email,
            },
        });
        if (existingUser) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Email already used. Please use another email!",
            }));
            return;
        }
        const otpVerification = yield prisma_1.prisma.otpVerification.findFirst({
            where: {
                email,
                otp,
                isExpired: false,
                isCorrect: false,
            },
        });
        if (!otpVerification) {
            next(new errors_1.CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
            return;
        }
        const now = Date.now();
        if (otpVerification.expiry <= now) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "OTP expired. Please resend new OTP!",
            }));
            return;
        }
        if (otpVerification.otp !== otp) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "Invalid OTP!",
            }));
            return;
        }
        // Create admin doc
        const hashPass = yield bcryptjs_1.default.hash(password, 10);
        const admin = yield prisma_1.prisma.admin.create({
            data: {
                name,
                email,
                socketId: "",
                password: hashPass,
                oauth: false,
            },
        });
        yield prisma_1.prisma.otpVerification.update({
            where: {
                id: otpVerification.id,
            },
            data: {
                isCorrect: true,
                isExpired: true,
            },
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-access-token",
            data: { id: admin.id, email: admin.email, role: "admin" },
            expiry: "1d",
            res,
            secret: process.env.ACCESS_TOKEN_SECRET,
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-refresh-token",
            data: { id: admin.id, email: admin.email, role: "admin" },
            expiry: "7d",
            res,
            secret: process.env.REFRESH_TOKEN_SECRET,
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
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.verifyEmail = verifyEmail;
// Get Sessions
const getSession = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const token = req.cookies["check-in-access-token"];
        if (!token) {
            next(new errors_1.CustomErrors({ statusCode: 400, message: "Token not provided!" }));
        }
        const cookieData = (0, cookies_1.getCookieData)({
            token,
            secret: process.env.ACCESS_TOKEN_SECRET,
        });
        let account;
        let organization = null;
        if (cookieData.role === "admin") {
            account = yield prisma_1.prisma.admin.findUnique({
                where: {
                    id: cookieData.id,
                },
            });
        }
        else {
            account = yield prisma_1.prisma.member.findUnique({
                where: {
                    id: cookieData.id,
                },
            });
            const memberOrganization = yield prisma_1.prisma.memberOrganization.findFirst({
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
            organization = memberOrganization === null || memberOrganization === void 0 ? void 0 : memberOrganization.organization;
        }
        if (!account) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: `${cookieData.role} not found!`,
            }));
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
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.getSession = getSession;
// Login Admin/Member
const login = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, password } = req.body;
        yield (0, auth_verification_1.checkSignInPermissions)(email, next);
        if (!email || !password) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "All fields are required!",
            }));
            return;
        }
        let account;
        let role = "";
        account = yield prisma_1.prisma.admin.findFirst({
            where: {
                email,
            },
        });
        role = "admin";
        if (!account) {
            account = yield prisma_1.prisma.member.findFirst({
                where: {
                    email,
                },
            });
            role = "member";
        }
        if (!account) {
            next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "Invalid email or password!",
            }));
            return;
        }
        const passOk = yield bcryptjs_1.default.compare(password, account.password);
        if (!passOk) {
            next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "Invalid email or password!",
            }));
            return;
        }
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-access-token",
            data: { id: account.id, email: account.email, role },
            expiry: "1d",
            res,
            secret: process.env.ACCESS_TOKEN_SECRET,
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-refresh-token",
            data: { id: account.id, email: account.email, role },
            expiry: "7d",
            res,
            secret: process.env.REFRESH_TOKEN_SECRET,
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
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.login = login;
// Logout
const logout = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        res.clearCookie("check-in-access-token");
        res.clearCookie("check-in-refresh-token");
        res.status(200).json({ success: true });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.logout = logout;
// Send forgot password OTP
const sendForgotPasswordOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email } = req.body;
        if (!email) {
            next(new errors_1.CustomErrors({ statusCode: 404, message: "Email is required!" }));
            return;
        }
        let account;
        account = yield prisma_1.prisma.admin.findFirst({
            where: {
                email,
            },
        });
        if (!account) {
            account = yield prisma_1.prisma.member.findFirst({
                where: {
                    email,
                },
            });
        }
        if (!account) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "No user found associated with this email address.",
            }));
            return;
        }
        // Create OTP
        const otp = crypto_1.default.randomInt(1000, 9999).toString();
        yield (0, auth_verification_1.checkOTP)(email, next);
        yield prisma_1.prisma.otpVerification.create({
            data: {
                email,
                otp,
                expiry: Date.now() + 1000 * 60 * 20,
                isExpired: false,
                isCorrect: false,
            },
        });
        // Send OTP
        yield (0, nodemailer_1.sendMail)({
            name: account.name,
            emailTo: email,
            otp,
            subject: "Reset Your Password",
            template: "RESET_PASSWORD",
        });
        res.send({ success: true });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.sendForgotPasswordOTP = sendForgotPasswordOTP;
// Verify Forgot Password OTP
const verifyForgotPasswordOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, otp } = req.body;
        if (!email || !otp) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "All field are required!",
            }));
            return;
        }
        const otpVerification = yield prisma_1.prisma.otpVerification.findFirst({
            where: {
                email,
                otp,
                isExpired: false,
                isCorrect: false,
            },
        });
        if (!otpVerification) {
            next(new errors_1.CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
            return;
        }
        const now = Date.now();
        if (otpVerification.expiry <= now) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "OTP expired. Please resend new OTP!",
            }));
            return;
        }
        if (otpVerification.otp !== otp) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "Invalid OTP!",
            }));
            return;
        }
        yield prisma_1.prisma.otpVerification.update({
            where: {
                id: otpVerification.id,
            },
            data: {
                isExpired: true,
                isCorrect: true,
            },
        });
        res.status(200).json({ success: true });
    }
    catch (error) {
        next(error);
    }
});
exports.verifyForgotPasswordOTP = verifyForgotPasswordOTP;
// Set new password and check OTP validation
const setNewPassword = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { otp, password, email } = req.body;
        if (!otp || !password || !email) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "All fields are required!",
            }));
            return;
        }
        // Checks Account
        let role = "admin";
        let account;
        account = yield prisma_1.prisma.admin.findFirst({
            where: {
                email,
            },
        });
        role = "admin";
        if (!account) {
            account = yield prisma_1.prisma.member.findFirst({
                where: {
                    email,
                },
            });
            role = "member";
        }
        if (!account) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "No user found associated with this email address.",
            }));
            return;
        }
        const existingOtpVerification = yield prisma_1.prisma.otpVerification.findFirst({
            where: {
                email,
                otp,
                isExpired: true,
                isCorrect: true,
            },
        });
        if (!existingOtpVerification) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Unverfied user. Please first verify yourself by OTP verification.",
            }));
            return;
        }
        const now = Date.now();
        if (existingOtpVerification.expiry <= now) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Session expired. Please resend OTP and set your new password under 20 minutes.",
            }));
            return;
        }
        const hashPass = yield bcryptjs_1.default.hash(password, 10);
        if (role === "admin") {
            yield prisma_1.prisma.admin.update({
                where: {
                    email,
                },
                data: {
                    password: hashPass,
                },
            });
        }
        else if (role === "member") {
            yield prisma_1.prisma.member.update({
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
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.setNewPassword = setNewPassword;
// Validate member invitation
const validateMemberInvitation = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { invitationId, organizationId, memberEmail } = req.body;
        const existingInvitation = yield prisma_1.prisma.memberInvitation.findUnique({
            where: {
                id: invitationId,
                memberEmail: memberEmail,
                organizationId: organizationId,
            },
        });
        if (!existingInvitation) {
            res.status(400).json({
                message: "Invitation not found. Please contact your company administrator!",
                code: "NOT_FOUND",
                success: false,
            });
            return;
        }
        const now = Date.now();
        if (existingInvitation.expiry <= now) {
            res.status(400).json({
                message: "This invitation has expired. Please contact your administrator to request a new invitation.",
                code: "EXPIRED",
                success: false,
            });
            return;
        }
        /*
          1. Check if member is already in database
          2. If already exist then return some STATUS
        */
        const existingMember = yield prisma_1.prisma.member.findFirst({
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
            const organization = yield prisma_1.prisma.organization.findUnique({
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
                return next(new errors_1.CustomErrors({
                    statusCode: 404,
                    message: "Organization not found.",
                }));
            }
            return res.status(200).json({
                status: "JOIN_ORGANIZATION",
                success: true,
                message: "Validation successfull,",
                organization,
                member: existingMember,
            });
        }
        else {
            return res.status(200).json({
                status: "CREATE_ACCOUNT",
                success: true,
                message: "Validation successfull,",
            });
        }
    }
    catch (error) {
        next(error);
    }
});
exports.validateMemberInvitation = validateMemberInvitation;
// Send member OTP
const sendMemberOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { name, email, password, organizationId, invitationId } = req.body;
        if (!name || !email || !password || !organizationId || !invitationId) {
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "All fields are required",
            }));
        }
        yield (0, auth_verification_1.checkSignupPermissions)(email, next);
        const invitation = yield prisma_1.prisma.memberInvitation.findUnique({
            where: {
                id: invitationId,
                organizationId: organizationId,
                memberEmail: email,
            },
        });
        if (!invitation) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Invitation not found. Please contact your company administrator to send invitation again!",
            }));
        }
        // Create OTP
        const otp = crypto_1.default.randomInt(1000, 9999).toString();
        yield (0, auth_verification_1.checkOTP)(email, next);
        // Create OTP Document in Database
        yield prisma_1.prisma.otpVerification.create({
            data: {
                email,
                otp,
                expiry: Date.now() + 1000 * 60 * 20,
                isExpired: false,
                isCorrect: false,
            },
        });
        // Send OTP
        yield (0, nodemailer_1.sendMail)({
            name,
            emailTo: email,
            otp,
            subject: "Your Member Verification Code",
            template: "OTP_EMAIL_VERIFICATION",
        });
        res.send({ success: true });
    }
    catch (error) {
        next(error);
    }
});
exports.sendMemberOTP = sendMemberOTP;
// Send member join OTP
const sendMemberJoinOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { name, email, organizationId, invitationId } = req.body;
        if (!name || !email || !organizationId || !invitationId) {
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "All fields are required",
            }));
        }
        yield (0, auth_verification_1.checkSignupPermissions)(email, next);
        const invitation = yield prisma_1.prisma.memberInvitation.findUnique({
            where: {
                id: invitationId,
                organizationId: organizationId,
                memberEmail: email,
            },
        });
        if (!invitation) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Invitation not found. Please contact your company administrator to send invitation again!",
            }));
        }
        // Create OTP
        const otp = crypto_1.default.randomInt(1000, 9999).toString();
        yield (0, auth_verification_1.checkOTP)(email, next);
        // Create OTP Document in Database
        yield prisma_1.prisma.otpVerification.create({
            data: {
                email,
                otp,
                expiry: Date.now() + 1000 * 60 * 20,
                isExpired: false,
                isCorrect: false,
            },
        });
        // Send OTP
        yield (0, nodemailer_1.sendMail)({
            name,
            emailTo: email,
            otp,
            subject: "Your Member Verification Code",
            template: "OTP_EMAIL_VERIFICATION",
        });
        res.send({ success: true });
    }
    catch (error) {
        next(error);
    }
});
exports.sendMemberJoinOTP = sendMemberJoinOTP;
// Resend member OTP
const resendMemberOTP = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, name } = req.body;
        if (!email || !name) {
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "All fields are required!",
            }));
            return;
        }
        yield (0, auth_verification_1.checkOTP)(email, next);
        const otp = crypto_1.default.randomInt(1000, 9999).toString();
        yield prisma_1.prisma.otpVerification.create({
            data: {
                email,
                otp,
                expiry: Date.now() + 1000 * 60 * 20,
                isExpired: false,
                isCorrect: false,
            },
        });
        yield (0, nodemailer_1.sendMail)({
            name,
            emailTo: email,
            otp,
            subject: "Your Verification Code",
            template: "OTP_EMAIL_VERIFICATION",
        });
        res.send({ success: true });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.resendMemberOTP = resendMemberOTP;
// Verify member email
const verifyMemberEmail = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId, invitationId, name, email, password, otp } = req.body;
        if (!organizationId ||
            !invitationId ||
            !name ||
            !email ||
            !password ||
            !otp) {
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "All fields are required!",
            }));
            return;
        }
        const existingMember = yield prisma_1.prisma.member.findFirst({
            where: {
                email,
            },
        });
        if (existingMember) {
            next(new errors_1.CustomErrors({
                statusCode: 409,
                message: "An account is already created with this emai!",
            }));
            return;
        }
        const invitation = yield prisma_1.prisma.memberInvitation.findUnique({
            where: {
                id: invitationId,
                organizationId,
                memberEmail: email,
            },
        });
        if (!invitation) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Invitation not found. Please contact your company administrator!",
            }));
            return;
        }
        const now = Date.now();
        if (invitation.expiry <= now) {
            next(new errors_1.CustomErrors({
                statusCode: 410,
                message: "Invitation expired. Please contact your company administrator to resend invitation link!",
            }));
            return;
        }
        const otpVerification = yield prisma_1.prisma.otpVerification.findFirst({
            where: {
                email,
                otp,
                isExpired: false,
                isCorrect: false,
            },
        });
        if (!otpVerification) {
            next(new errors_1.CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
            return;
        }
        if (otpVerification.expiry <= now) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 410,
                message: "OTP expired. Please resend new OTP!",
            }));
            return;
        }
        if (otpVerification.otp !== otp) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "Invalid OTP!",
            }));
            return;
        }
        // Create member doc
        const hashPass = yield bcryptjs_1.default.hash(password, 10);
        const member = yield prisma_1.prisma.member.create({
            data: {
                name,
                email,
                socketId: "",
                password: hashPass,
            },
        });
        yield prisma_1.prisma.memberInfo.create({
            data: {
                memberId: member.id,
                organizationId,
                designation: invitation.designation,
            },
        });
        yield prisma_1.prisma.memberOrganization.create({
            data: {
                organizationId,
                memberId: member.id,
            },
        });
        yield prisma_1.prisma.otpVerification.update({
            where: {
                id: otpVerification.id,
            },
            data: {
                isCorrect: true,
                isExpired: true,
            },
        });
        yield prisma_1.prisma.memberPending.updateMany({
            where: {
                email,
            },
            data: {
                status: "accepted",
            },
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-access-token",
            data: { id: member.id, email: member.email, role: "member" },
            expiry: "1d",
            res,
            secret: process.env.ACCESS_TOKEN_SECRET,
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-refresh-token",
            data: { id: member.id, email: member.email, role: "member" },
            expiry: "7d",
            res,
            secret: process.env.REFRESH_TOKEN_SECRET,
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
    }
    catch (error) {
        next(error);
    }
});
exports.verifyMemberEmail = verifyMemberEmail;
// Verify member join email
const verifyMemberJoinEmail = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId, invitationId, name, email, otp, memberId } = req.body;
        if (!organizationId || !invitationId || !name || !email || !otp) {
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "All fields are required!",
            }));
            return;
        }
        const existingMember = yield prisma_1.prisma.member.findFirst({
            where: {
                email,
            },
        });
        if (!existingMember) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Unauthorized user!",
            }));
            return;
        }
        const invitation = yield prisma_1.prisma.memberInvitation.findUnique({
            where: {
                id: invitationId,
                organizationId,
                memberEmail: email,
            },
        });
        if (!invitation) {
            next(new errors_1.CustomErrors({
                statusCode: 404,
                message: "Invitation not found. Please contact your company administrator!",
            }));
            return;
        }
        const now = Date.now();
        if (invitation.expiry <= now) {
            next(new errors_1.CustomErrors({
                statusCode: 410,
                message: "Invitation expired. Please contact your company administrator to resend invitation link!",
            }));
            return;
        }
        const otpVerification = yield prisma_1.prisma.otpVerification.findFirst({
            where: {
                email,
                otp,
                isExpired: false,
                isCorrect: false,
            },
        });
        if (!otpVerification) {
            next(new errors_1.CustomErrors({ statusCode: 404, message: "Invalid OTP!" }));
            return;
        }
        if (otpVerification.expiry <= now) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 410,
                message: "OTP expired. Please resend new OTP!",
            }));
            return;
        }
        if (otpVerification.otp !== otp) {
            yield prisma_1.prisma.otpVerification.update({
                where: {
                    id: otpVerification.id,
                },
                data: {
                    isExpired: true,
                },
            });
            next(new errors_1.CustomErrors({
                statusCode: 400,
                message: "Invalid OTP!",
            }));
            return;
        }
        yield prisma_1.prisma.memberOrganization.create({
            data: {
                organizationId,
                memberId,
            },
        });
        yield prisma_1.prisma.otpVerification.update({
            where: {
                id: otpVerification.id,
            },
            data: {
                isCorrect: true,
                isExpired: true,
            },
        });
        yield prisma_1.prisma.memberPending.updateMany({
            where: {
                email,
            },
            data: {
                status: "accepted",
            },
        });
        yield prisma_1.prisma.memberInfo.create({
            data: {
                memberId: existingMember.id,
                organizationId,
                designation: invitation.designation,
            },
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-access-token",
            data: {
                id: existingMember.id,
                email: existingMember.email,
                role: "member",
            },
            expiry: "1d",
            res,
            secret: process.env.ACCESS_TOKEN_SECRET,
        });
        (0, cookies_1.generateAndSetCookie)({
            cookieName: "check-in-refresh-token",
            data: {
                id: existingMember.id,
                email: existingMember.email,
                role: "member",
            },
            expiry: "7d",
            res,
            secret: process.env.REFRESH_TOKEN_SECRET,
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
    }
    catch (error) {
        next(error);
    }
});
exports.verifyMemberJoinEmail = verifyMemberJoinEmail;
