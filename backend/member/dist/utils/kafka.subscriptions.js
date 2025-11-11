"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.kafkaSubscriptions = void 0;
const kafka_1 = require("./kafka");
const nodemailer_1 = require("./nodemailer");
const prisma_1 = require("./prisma");
const kafkaSubscriptions = (io) => __awaiter(void 0, void 0, void 0, function* () {
    kafka_1.consumer.subscribe({
        topics: [
            "organization-created",
            "Member-Message",
            "member-updated-message",
        ],
        fromBeginning: true,
    });
    kafka_1.consumer.run({
        eachMessage: (_a) => __awaiter(void 0, [_a], void 0, function* ({ message, topic, heartbeat }) {
            organizationCreated({
                data: JSON.parse(message.value),
                topic,
                io,
            });
            receiveMemberMessage({
                topic,
                data: JSON.parse(message.value),
                io,
            });
            memberUpdatedMessage({
                topic,
                data: JSON.parse(message.value),
                io,
            });
            yield heartbeat();
        }),
    });
});
exports.kafkaSubscriptions = kafkaSubscriptions;
const organizationCreated = (_a) => __awaiter(void 0, [_a], void 0, function* ({ topic, data, io, }) {
    if (topic !== "organization-created")
        return;
    const organizationId = data.organizationId;
    const organizationName = data.organizationName;
    const organizationImage = data.organizationImage;
    // CLIENT_BASE_URL;
    for (const member of data.members) {
        // making invitation doc in database
        const newInvitation = yield prisma_1.prisma.memberInvitation.create({
            data: {
                memberEmail: member.email,
                designation: member.designation,
                expiry: Date.now() + 1000 * 60 * 60 * 24 * 2,
                organizationId,
            },
        });
        const inviteLink = `${process.env.CLIENT_BASE_URL}/member/login?invitationId=${newInvitation.id}&organizationId=${organizationId}&memberEmail=${member.email}`;
        // Sending Email
        yield (0, nodemailer_1.sendInvitationMail)({
            emailTo: member.email,
            subject: "Your Invitation Link",
            orgImage: organizationImage,
            orgName: organizationName,
            inviteLink: inviteLink,
        });
        console.log(`Email sended to ${member.email}`);
    }
});
const receiveMemberMessage = (_a) => __awaiter(void 0, [_a], void 0, function* ({ topic, data, io, }) {
    if (topic === "Member-Message") {
        const member = yield prisma_1.prisma.member.findUnique({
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
        if (!member)
            return;
        yield prisma_1.prisma.memberReceive.create({
            data: {
                chatId: data.chatId,
                MemberId: member.id,
            },
        });
        const chat = yield prisma_1.prisma.chat.update({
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
        kafka_1.producer.send({
            topic: "admin-updated-message",
            messages: [
                {
                    value: JSON.stringify(Object.assign(Object.assign({}, payloadData), { toId: data.toId })),
                },
            ],
        });
    }
});
const memberUpdatedMessage = (_a) => __awaiter(void 0, [_a], void 0, function* ({ topic, data, io, }) {
    if (topic === "member-updated-message") {
        const member = yield prisma_1.prisma.member.findUnique({
            where: {
                id: data.id,
            },
            select: {
                socketId: true,
            },
        });
        io.to((member === null || member === void 0 ? void 0 : member.socketId) || "").emit("message-receive", data);
    }
});
