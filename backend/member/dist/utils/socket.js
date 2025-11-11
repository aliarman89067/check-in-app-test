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
exports.socketIo = void 0;
const socket_io_1 = require("socket.io");
const cookie_1 = require("cookie");
const socket_middleware_1 = require("../middleware/socket.middleware");
const prisma_1 = require("./prisma");
const kafka_1 = require("./kafka");
const ip_permissons_socket_1 = require("./ip-permissons-socket");
const socketIo = (server) => {
    const io = new socket_io_1.Server(server, {
        cors: { origin: ["http://localhost:3000"], credentials: true },
    });
    io.on("connection", (socket) => __awaiter(void 0, void 0, void 0, function* () {
        const { role, ip } = socket.handshake.auth;
        if (!socket.request.headers.cookie)
            return;
        const cookies = (0, cookie_1.parse)(socket.request.headers.cookie);
        const token = cookies["check-in-access-token"];
        yield (0, socket_middleware_1.syncSocket)({ role, socketId: socket.id, token });
        const handleMessage = (data) => __awaiter(void 0, void 0, void 0, function* () {
            if (data.type === "MEMBER_ADMIN") {
                const isValid = yield (0, ip_permissons_socket_1.checkIPPermissionSocket)({
                    ip,
                    organizationId: data.organizationId,
                    rule: "CHATSEND",
                });
                if (!isValid) {
                    socket.emit("ip-error", { chatId: data.chatId });
                    return;
                }
                const chat = yield prisma_1.prisma.chat.create({
                    data: {
                        chatId: data.chatId,
                        text: data.message,
                        files: data.files,
                        organizationId: data.organizationId,
                        images: data.images,
                        status: "SENDING",
                    },
                });
                yield prisma_1.prisma.memberSend.create({
                    data: {
                        chatId: chat.chatId,
                        MemberId: data.memberId,
                    },
                });
                kafka_1.producer.send({
                    topic: "Admin-Message",
                    messages: [
                        {
                            value: JSON.stringify(Object.assign(Object.assign({}, data), { createdAt: chat.createdAt })),
                        },
                    ],
                });
            }
            if (data.type === "MEMBER_MEMBER") {
                const isValid = yield (0, ip_permissons_socket_1.checkIPPermissionSocket)({
                    ip,
                    organizationId: data.organizationId,
                    rule: "CHATSEND",
                });
                if (!isValid) {
                    socket.emit("ip-error", true);
                    return;
                }
                yield prisma_1.prisma.chat.create({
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
                yield prisma_1.prisma.memberSend.create({
                    data: {
                        chatId: data.chatId,
                        MemberId: data.memberId,
                        deleteForMe: false,
                    },
                });
                yield prisma_1.prisma.memberReceive.create({
                    data: {
                        chatId: data.chatId,
                        MemberId: data.toId,
                    },
                });
                const updatedChat = yield prisma_1.prisma.chat.update({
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
                const member = yield prisma_1.prisma.member.findUnique({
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
                    email: member === null || member === void 0 ? void 0 : member.email,
                    image: member === null || member === void 0 ? void 0 : member.image,
                    name: member === null || member === void 0 ? void 0 : member.name,
                    status: updatedChat.status,
                    message: updatedChat.text,
                    images: updatedChat.images,
                    files: updatedChat.files,
                    toId: data.memberId,
                    createdAt: updatedChat.createdAt,
                };
                io.to((member === null || member === void 0 ? void 0 : member.socketId) || "").emit("message-receive", toMemberData);
            }
        });
        socket.on("message", (data) => handleMessage(JSON.parse(data)));
    }));
    return io;
};
exports.socketIo = socketIo;
