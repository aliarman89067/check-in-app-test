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
const socket_middleware_1 = require("../middlewares/socket.middleware");
const prisma_1 = require("./prisma");
const kafka_1 = require("./kafka");
const socketIo = (server) => {
    const io = new socket_io_1.Server(server, {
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
    io.on("connection", (socket) => __awaiter(void 0, void 0, void 0, function* () {
        const { role } = socket.handshake.auth;
        if (!socket.request.headers.cookie)
            return;
        const cookies = (0, cookie_1.parse)(socket.request.headers.cookie);
        const token = cookies["check-in-access-token"];
        yield (0, socket_middleware_1.syncSocket)({ role, socketId: socket.id, token });
        const handleMessage = (data) => __awaiter(void 0, void 0, void 0, function* () {
            if (data.type === "ADMIN_MEMBER") {
                const chat = yield prisma_1.prisma.chat.create({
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
                yield prisma_1.prisma.adminSend.create({
                    data: {
                        chatId: chat.chatId,
                        adminId: data.adminId,
                        deleteForMe: false,
                    },
                });
                kafka_1.producer.send({
                    topic: "Member-Message",
                    messages: [
                        {
                            value: JSON.stringify(Object.assign(Object.assign({}, data), { createdAt: chat.createdAt })),
                        },
                    ],
                });
            }
        });
        socket.on("message", (data) => handleMessage(JSON.parse(data)));
    }));
    return io;
};
exports.socketIo = socketIo;
