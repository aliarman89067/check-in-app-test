"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invitationTemplate = void 0;
const invitationTemplate = ({ orgName, orgImage, inviteLink, }) => {
    return `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f4f4f4; padding: 30px 0;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); overflow: hidden;">
            <!-- App Branding -->
            <tr>
              <td align="center" style="padding: 20px 0 0;">
                <img src="https://fra.cloud.appwrite.io/v1/storage/buckets/68555d62002ed92304ff/files/68555dfb001486160dbf/view?project=68555d26002e2308ac5a&mode=admin" alt="Check In Logo" style="width: 50px; height: 50px; object-fit: contain;" />
                <h3 style="margin: 10px 0 0; font-size: 18px; color: #666666;">Check IN</h3>
              </td>
            </tr>

            <!-- Organization Logo -->
            <tr>
              <td style="padding: 10px 40px;">              
                <img src="${orgImage}" alt="${orgName} Logo" style="width: 70px; height: 70px; object-fit: contain; border-radius: 8px;" />
              </td>
            </tr>

            <!-- Content -->
            <tr>
              <td style="padding: 0 40px;">
                <h2 style="color: #333333;">You're Invited to Join ${orgName}</h2>
                <p style="font-size: 16px; color: #555555; line-height: 1.6;">
                  You've been invited to join <strong>${orgName}</strong> on check in. Click the link below to accept your invitation and get started.
                </p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${inviteLink}">${inviteLink}</a>
                </div>
                <p style="font-size: 14px; color: #999999;">
                  If you did not expect this invitation, you can safely ignore this email.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 30px 40px 40px 40px; text-align: center;">
                <p style="font-size: 12px; color: #aaaaaa;">
                  &copy; ${new Date().getFullYear()} Check IN. All rights reserved.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
};
exports.invitationTemplate = invitationTemplate;
