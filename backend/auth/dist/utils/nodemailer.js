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
exports.sendMail = exports.transport = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
require("dotenv/config");
const verification_template_1 = require("../templates/verification.template");
const resetpassword_template_1 = require("../templates/resetpassword.template");
exports.transport = nodemailer_1.default.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    service: process.env.SMTP_SERVICE,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});
const sendMail = (_a) => __awaiter(void 0, [_a], void 0, function* ({ name, emailTo, subject, otp, template, }) {
    exports.transport.sendMail({
        from: process.env.SMTP_USER,
        to: emailTo,
        subject,
        html: getTemplate({ template, name, emailTo, otp }),
    });
});
exports.sendMail = sendMail;
const getTemplate = ({ template, emailTo, name, otp }) => {
    if (template === "OTP_EMAIL_VERIFICATION") {
        return (0, verification_template_1.verificationTemplate)({
            name: name,
            otp: otp,
        });
    }
    else if (template === "RESET_PASSWORD") {
        return (0, resetpassword_template_1.resetPasswordTemplate)({
            name: name,
            otp: otp,
        });
    }
};
