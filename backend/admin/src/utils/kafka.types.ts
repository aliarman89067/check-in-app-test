export type ReceiveMemberMessageType = {
  message: string;
  memberId: string;
  toId: string;
  name: string;
  email: string;
  image: string;
  createdAt: string;
  images: string[];
  files: { fileUrl: string; iconUrl: string; fileName: string; ext: string }[];
  chatId: string;
  type: "MEMBER_ADMIN" | "MEMBER_MEMBER";
};

export type UpdateAdminMessage = {
  id: string;
  chatId: string;
  email: string;
  image: string;
  imagesUrl: string[];
  name: string;
  status: string;
  message: string;
};
