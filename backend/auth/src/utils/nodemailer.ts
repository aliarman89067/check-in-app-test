import nodemailer from "nodemailer";
import "dotenv/config";
import { verificationTemplate } from "../templates/verification.template";
import { resetPasswordTemplate } from "../templates/resetpassword.template";

export const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  service: process.env.SMTP_SERVICE!,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

type TemplateType = "OTP_EMAIL_VERIFICATION" | "RESET_PASSWORD";

interface SendMailProps {
  name: string;
  emailTo: string;
  subject: string;
  otp: string;
  template: TemplateType;
}

export const sendMail = async ({
  name,
  emailTo,
  subject,
  otp,
  template,
}: SendMailProps) => {
  transport.sendMail({
    from: process.env.SMTP_USER,
    to: emailTo,
    subject,
    html: getTemplate({ template, name, emailTo, otp }),
  });
};

interface GetTemplateProps {
  template: TemplateType;
  name?: string;
  emailTo?: string;
  otp?: string;
}

const getTemplate = ({ template, emailTo, name, otp }: GetTemplateProps) => {
  if (template === "OTP_EMAIL_VERIFICATION") {
    return verificationTemplate({
      name: name!,
      otp: otp!,
    });
  } else if (template === "RESET_PASSWORD") {
    return resetPasswordTemplate({
      name: name!,
      otp: otp!,
    });
  }
};
