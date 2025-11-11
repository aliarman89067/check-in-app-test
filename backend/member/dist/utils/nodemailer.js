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
exports.sendVerificationMail = exports.sendInvitationMail = exports.transport = void 0;
require("dotenv/config");
const nodemailer_1 = __importDefault(require("nodemailer"));
const invitationTemplate_1 = require("../templates/invitationTemplate");
const verification_template_1 = require("../templates/verification.template");
exports.transport = nodemailer_1.default.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    service: process.env.SMTP_SERVICE,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});
const sendInvitationMail = (_a) => __awaiter(void 0, [_a], void 0, function* ({ inviteLink, emailTo, orgImage, orgName, subject, }) {
    yield exports.transport.sendMail({
        from: process.env.SMTP_USER,
        to: emailTo,
        subject,
        html: (0, invitationTemplate_1.invitationTemplate)({ inviteLink, orgImage, orgName }),
    });
});
exports.sendInvitationMail = sendInvitationMail;
const sendVerificationMail = (_a) => __awaiter(void 0, [_a], void 0, function* ({ name, emailTo, otp, subject, template, }) {
    yield exports.transport.sendMail({
        from: process.env.SMTP_USER,
        to: emailTo,
        subject,
        html: (0, verification_template_1.verificationTemplate)({ name, otp }),
    });
});
exports.sendVerificationMail = sendVerificationMail;
