import { DefaultEventsMap, Server, Socket } from "socket.io";
import { parse } from "cookie";
import { syncSocket } from "../middlewares/socket.middleware";
import { MessageType } from "./socket.types";
import { prisma } from "./prisma";
import { producer } from "./kafka";

export const socketIo = (server: any) => {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    cookie: {
      name: "io",
      path: "/",
      httpOnly: true,
      sameSite: "lax",
    },
  });
  io.on("connection", async (socket) => {
    const { role } = socket.handshake.auth;
    if (!socket.request.headers.cookie) return;
    const cookies = parse(socket.request.headers.cookie);
    const token = cookies["check-in-access-token"];
    await syncSocket({ role, socketId: socket.id, token });

    const handleMessage = async (data: MessageType) => {
      if (data.type === "ADMIN_MEMBER") {
        const chat = await prisma.chat.create({
          data: {
            text: data.message,
            images: data.images,
            organizationId: data.organizationId,
            files: data.files,
            chatId: data.chatId,
            status: "SENDING",
            deleteForEveryone: false,
          },
        });
        await prisma.adminSend.create({
          data: {
            chatId: chat.chatId,
            adminId: data.adminId,
            deleteForMe: false,
          },
        });
        producer.send({
          topic: "Member-Message",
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
    };

    socket.on("message", (data) => handleMessage(JSON.parse(data)));
  });
  return io;
};
