import { DefaultEventsMap, Server } from "socket.io";
import { consumer, producer } from "./kafka";
import { ReceiveMemberMessageType, UpdateAdminMessage } from "./kafka.types";
import { prisma } from "./prisma";

type IoType = Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, any>;

export const kafkaSubscriptions = async (io: IoType) => {
  consumer.subscribe({
    topics: ["Admin-Message", "admin-updated-message"],
    fromBeginning: true,
  });
  consumer.run({
    eachMessage: async ({ message, topic, heartbeat }) => {
      const data = JSON.parse(message.value as any);
      receiveMemberMessage(topic, data, io);
      adminUpdatedMessage({ topic, data, io });
      await heartbeat();
    },
  });
};

const receiveMemberMessage = async (
  topic: string,
  data: ReceiveMemberMessageType,
  io: IoType
) => {
  if (topic === "Admin-Message") {
    const admin = await prisma.admin.findUnique({
      where: {
        id: data.toId,
      },
      select: {
        id: true,
        socketId: true,
        email: true,
        name: true,
        image: true,
      },
    });
    if (!admin) return;
    await prisma.adminReceive.create({
      data: {
        chatId: data.chatId,
        adminId: admin.id,
      },
    });
    const chat = await prisma.chat.update({
      where: {
        chatId: data.chatId,
      },
      data: {
        status: "SENDED",
      },
    });
    const payloadData = {
      id: data.memberId,
      chatId: data.chatId,
      email: data.email,
      image: data.image,
      images: data.images,
      files: data.files,
      name: data.name,
      createdAt: data.createdAt,
      status: chat.status,
      message: chat.text,
      toId: data.memberId,
    };
    io.to(admin.socketId).emit("message-receive", payloadData);
    producer.send({
      topic: "member-updated-message",
      messages: [
        {
          value: JSON.stringify({ ...payloadData, toId: data.toId }),
        },
      ],
    });
  }
};

const adminUpdatedMessage = async ({
  topic,
  data,
  io,
}: {
  topic: string;
  data: UpdateAdminMessage;
  io: IoType;
}) => {
  if (topic === "admin-updated-message") {
    const admin = await prisma.admin.findUnique({
      where: {
        id: data.id,
      },
      select: {
        socketId: true,
      },
    });
    console.log("Admin Socket Id ", admin?.socketId);
    io.to(admin?.socketId || "").emit("message-receive", data);
  }
};
