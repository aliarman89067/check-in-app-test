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
const prisma_1 = require("./prisma");
const kafkaSubscriptions = (io) => __awaiter(void 0, void 0, void 0, function* () {
    kafka_1.consumer.subscribe({
        topics: ["Admin-Message", "admin-updated-message"],
        fromBeginning: true,
    });
    kafka_1.consumer.run({
        eachMessage: (_a) => __awaiter(void 0, [_a], void 0, function* ({ message, topic, heartbeat }) {
            const data = JSON.parse(message.value);
            receiveMemberMessage(topic, data, io);
            adminUpdatedMessage({ topic, data, io });
            yield heartbeat();
        }),
    });
});
exports.kafkaSubscriptions = kafkaSubscriptions;
const receiveMemberMessage = (topic, data, io) => __awaiter(void 0, void 0, void 0, function* () {
    if (topic === "Admin-Message") {
        const admin = yield prisma_1.prisma.admin.findUnique({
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
        if (!admin)
            return;
        yield prisma_1.prisma.adminReceive.create({
            data: {
                chatId: data.chatId,
                adminId: admin.id,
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
        kafka_1.producer.send({
            topic: "member-updated-message",
            messages: [
                {
                    value: JSON.stringify(Object.assign(Object.assign({}, payloadData), { toId: data.toId })),
                },
            ],
        });
    }
});
const adminUpdatedMessage = (_a) => __awaiter(void 0, [_a], void 0, function* ({ topic, data, io, }) {
    if (topic === "admin-updated-message") {
        const admin = yield prisma_1.prisma.admin.findUnique({
            where: {
                id: data.id,
            },
            select: {
                socketId: true,
            },
        });
        console.log("Admin Socket Id ", admin === null || admin === void 0 ? void 0 : admin.socketId);
        io.to((admin === null || admin === void 0 ? void 0 : admin.socketId) || "").emit("message-receive", data);
    }
});
