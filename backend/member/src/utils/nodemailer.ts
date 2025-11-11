import "dotenv/config";
import nodemailer from "nodemailer";
import { invitationTemplate } from "../templates/invitationTemplate";
import { verificationTemplate } from "../templates/verification.template";

export const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  service: process.env.SMTP_SERVICE!,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

type TemplateType = "MEMBER_INVITATION" | "OTP_EMAIL_VERIFICATION";

interface SendMailProps {
  name: string;
  emailTo: string;
  subject: string;
  otp: string;
  template: TemplateType;
}

interface MailProps {
  emailTo: string;
  subject: string;
}
interface SendInvitationMailProps extends MailProps {
  inviteLink: string;
  orgImage: string;
  orgName: string;
}

export const sendInvitationMail = async ({
  inviteLink,
  emailTo,
  orgImage,
  orgName,
  subject,
}: SendInvitationMailProps) => {
  await transport.sendMail({
    from: process.env.SMTP_USER,
    to: emailTo,
    subject,
    html: invitationTemplate({ inviteLink, orgImage, orgName }),
  });
};

interface SendVerificationMailProps {
  name: string;
  emailTo: string;
  otp: string;
  subject: string;
  template: TemplateType;
}
export const sendVerificationMail = async ({
  name,
  emailTo,
  otp,
  subject,
  template,
}: SendVerificationMailProps) => {
  await transport.sendMail({
    from: process.env.SMTP_USER,
    to: emailTo,
    subject,
    html: verificationTemplate({ name, otp }),
  });
};
