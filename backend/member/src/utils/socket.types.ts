export type MessageType = {
  message: string;
  chatId: string;
  memberId: string;
  toId: string;
  name: string;
  organizationId: string;
  image: string | null;
  images: string[];
  files: { fileUrl: string; iconUrl: string }[];
  email: string;
  type: "MEMBER_ADMIN" | "MEMBER_MEMBER";
};
