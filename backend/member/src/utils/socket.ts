import { Server } from "socket.io";
import { parse } from "cookie";
import { syncSocket } from "../middleware/socket.middleware";
import { MessageType } from "./socket.types";
import { prisma } from "./prisma";
import { producer } from "./kafka";
import { checkIPPermissionSocket } from "./ip-permissons-socket";

export const socketIo = (server: any) => {
  const io = new Server(server, {
    cors: { origin: ["http://localhost:3000"], credentials: true },
  });
  io.on("connection", async (socket) => {
    const { role, ip } = socket.handshake.auth;
    if (!socket.request.headers.cookie) return;
    const cookies = parse(socket.request.headers.cookie);
    const token = cookies["check-in-access-token"];
    await syncSocket({ role, socketId: socket.id, token });
    const handleMessage = async (data: MessageType) => {
      if (data.type === "MEMBER_ADMIN") {
        const isValid = await checkIPPermissionSocket({
          ip,
          organizationId: data.organizationId,
          rule: "CHATSEND",
        });
        if (!isValid) {
          socket.emit("ip-error", { chatId: data.chatId });
          return;
        }
        const chat = await prisma.chat.create({
          data: {
            chatId: data.chatId,
            text: data.message,
            files: data.files,
            organizationId: data.organizationId,
            images: data.images,
            status: "SENDING",
          },
        });
        await prisma.memberSend.create({
          data: {
            chatId: chat.chatId,
            MemberId: data.memberId,
          },
        });
        producer.send({
          topic: "Admin-Message",
          messages: [
            {
              value: JSON.stringify({
                ...data,
                createdAt: chat.createdAt,
              }),
            },
          ],
        });
      }
      if (data.type === "MEMBER_MEMBER") {
        const isValid = await checkIPPermissionSocket({
          ip,
          organizationId: data.organizationId,
          rule: "CHATSEND",
        });
        if (!isValid) {
          socket.emit("ip-error", true);
          return;
        }
        await prisma.chat.create({
          data: {
            text: data.message,
            chatId: data.chatId,
            images: data.images,
            organizationId: data.organizationId,
            files: data.files,
            status: "SENDING",
            deleteForEveryone: false,
          },
        });
        await prisma.memberSend.create({
          data: {
            chatId: data.chatId,
            MemberId: data.memberId,
            deleteForMe: false,
          },
        });
        await prisma.memberReceive.create({
          data: {
            chatId: data.chatId,
            MemberId: data.toId,
          },
        });
        const updatedChat = await prisma.chat.update({
          where: {
            chatId: data.chatId,
          },
          data: {
            status: "SENDED",
          },
        });
        const memberData = {
          id: data.memberId,
          chatId: data.chatId,
          email: data.email,
          image: data.image,
          name: data.name,
          status: updatedChat.status,
          message: updatedChat.text,
          images: updatedChat.images,
          files: updatedChat.files,
          createdAt: updatedChat.createdAt,
          toId: data.toId,
        };
        socket.emit("message-receive", memberData);
        const member = await prisma.member.findUnique({
          where: {
            id: data.toId,
          },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            socketId: true,
          },
        });
        const toMemberData = {
          id: data.memberId,
          chatId: data.chatId,
          email: member?.email,
          image: member?.image,
          name: member?.name,
          status: updatedChat.status,
          message: updatedChat.text,
          images: updatedChat.images,
          files: updatedChat.files,
          toId: data.memberId,
          createdAt: updatedChat.createdAt,
        };
        io.to(member?.socketId || "").emit("message-receive", toMemberData);
      }
    };

    socket.on("message", (data) => handleMessage(JSON.parse(data)));
  });
  return io;
};
