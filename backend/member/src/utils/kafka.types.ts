import { DefaultEventsMap, Server } from "socket.io";

type IoType = Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, any>;

export type OrganizationCreated = {
  topic: string;
  data: {
    organizationId: string;
    organizationName: string;
    organizationImage: string;
    members: { id: string; email: string; designation: string }[];
  };
  io: IoType;
};

export type ReceiveMemberMessageType = {
  message: string;
  adminId: string;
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

export type UpdateMemberMessage = {
  id: string;
  chatId: string;
  email: string;
  image: string;
  name: string;
  status: string;
  message: string;
};
