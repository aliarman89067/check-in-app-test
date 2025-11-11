export type MessageType = {
  message: string;
  adminId: string;
  chatId: string;
  toId: string;
  organizationId: string;
  images: string[];
  files: { fileUrl: string; iconUrl: string }[];
  name: string;
  image: string | null;
  email: string;
  type: "MEMBER_ADMIN" | "ADMIN_MEMBER" | "MEMBER_MEMBER";
};
