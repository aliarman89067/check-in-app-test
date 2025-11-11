import { DefaultEventsMap, Server } from "socket.io";
import { consumer, producer } from "./kafka";
import {
  OrganizationCreated,
  ReceiveMemberMessageType,
  UpdateMemberMessage,
} from "./kafka.types";
import { sendInvitationMail } from "./nodemailer";
import { prisma } from "./prisma";

type IoType = Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, any>;

export const kafkaSubscriptions = async (io: IoType) => {
  consumer.subscribe({
    topics: [
      "organization-created",
      "Member-Message",
      "member-updated-message",
    ],
    fromBeginning: true,
  });
  consumer.run({
    eachMessage: async ({ message, topic, heartbeat }) => {
      organizationCreated({
        data: JSON.parse(message.value as any),
        topic,
        io,
      });
      receiveMemberMessage({
        topic,
        data: JSON.parse(message.value as any),
        io,
      });
      memberUpdatedMessage({
        topic,
        data: JSON.parse(message.value as any),
        io,
      });
      await heartbeat();
    },
  });
};

const organizationCreated = async ({
  topic,
  data,
  io,
}: OrganizationCreated) => {
  if (topic !== "organization-created") return;

  const organizationId = data.organizationId;
  const organizationName = data.organizationName;
  const organizationImage = data.organizationImage;
  // CLIENT_BASE_URL;
  for (const member of data.members) {
    // making invitation doc in database
    const newInvitation = await prisma.memberInvitation.create({
      data: {
        memberEmail: member.email,
        designation: member.designation,
        expiry: Date.now() + 1000 * 60 * 60 * 24 * 2,
        organizationId,
      },
    });
    const inviteLink = `${process.env.CLIENT_BASE_URL}/member/login?invitationId=${newInvitation.id}&organizationId=${organizationId}&memberEmail=${member.email}`;
    // Sending Email
    await sendInvitationMail({
      emailTo: member.email,
      subject: "Your Invitation Link",
      orgImage: organizationImage,
      orgName: organizationName,
      inviteLink: inviteLink,
    });
    console.log(`Email sended to ${member.email}`);
  }
};

const receiveMemberMessage = async ({
  topic,
  data,
  io,
}: {
  topic: string;
  data: ReceiveMemberMessageType;
  io: IoType;
}) => {
  if (topic === "Member-Message") {
    const member = await prisma.member.findUnique({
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
    if (!member) return;
    await prisma.memberReceive.create({
      data: {
        chatId: data.chatId,
        MemberId: member.id,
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
      id: data.adminId,
      chatId: data.chatId,
      email: data.email,
      image: data.image,
      name: data.name,
      images: data.images,
      files: data.files,
      createdAt: data.createdAt,
      status: chat.status,
      message: chat.text,
      toId: data.adminId,
    };

    io.to(member.socketId).emit("message-receive", payloadData);
    producer.send({
      topic: "admin-updated-message",
      messages: [
        {
          value: JSON.stringify({ ...payloadData, toId: data.toId }),
        },
      ],
    });
  }
};

const memberUpdatedMessage = async ({
  topic,
  data,
  io,
}: {
  topic: string;
  data: UpdateMemberMessage;
  io: IoType;
}) => {
  if (topic === "member-updated-message") {
    const member = await prisma.member.findUnique({
      where: {
        id: data.id,
      },
      select: {
        socketId: true,
      },
    });
    io.to(member?.socketId || "").emit("message-receive", data);
  }
};
