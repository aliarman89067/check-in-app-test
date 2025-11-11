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
exports.getRecentChats = exports.deleteAllChats = exports.deleteForMe = exports.getPresignedUrl = exports.getChats = void 0;
const prisma_1 = require("../utils/prisma");
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const error_1 = require("../utils/error");
const s3Client = new client_s3_1.S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY,
        secretAccessKey: process.env.AWS_SECRET_KEY,
    },
});
const getChats = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        console.log("Admin Id ", adminId);
        const { memberId, organizationId } = req.params;
        console.log("Member id ", memberId);
        const chats = yield prisma_1.prisma.chat.findMany({
            where: {
                AND: [
                    // Must involve this admin
                    {
                        OR: [
                            {
                                adminSend: {
                                    some: {
                                        adminId: adminId,
                                        deleteForMe: false,
                                    },
                                },
                                deleteForEveryone: false,
                            },
                            {
                                adminReceive: {
                                    some: {
                                        adminId: adminId,
                                    },
                                },
                            },
                        ],
                    },
                    // Must involve this member
                    {
                        OR: [
                            {
                                memberSend: {
                                    some: {
                                        MemberId: memberId,
                                    },
                                },
                            },
                            {
                                memberReceive: {
                                    some: {
                                        MemberId: memberId,
                                    },
                                },
                            },
                        ],
                    },
                ],
                organizationId,
            },
            include: {
                memberSend: {
                    include: {
                        member: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                image: true,
                            },
                        },
                    },
                },
                memberReceive: {
                    include: {
                        member: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                image: true,
                            },
                        },
                    },
                },
                adminSend: {
                    include: {
                        admin: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                image: true,
                            },
                        },
                    },
                },
                adminReceive: {
                    include: {
                        admin: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                image: true,
                            },
                        },
                    },
                },
            },
        });
        const formatted = chats.map((chat) => {
            const sendId = chat.memberSend.length > 0
                ? chat.memberSend[0].MemberId
                : chat.adminSend[0].adminId;
            const name = chat.memberSend.length > 0
                ? chat.memberSend[0].member.name
                : chat.adminSend[0].admin.name;
            const email = chat.memberSend.length > 0
                ? chat.memberSend[0].member.email
                : chat.adminSend[0].admin.email;
            const image = chat.memberSend.length > 0
                ? chat.memberSend[0].member.image
                : chat.adminSend[0].admin.image;
            return {
                id: sendId,
                chatId: chat.chatId,
                message: chat.text,
                status: chat.status,
                image,
                email,
                name,
                images: chat.images,
                files: chat.files,
                createdAt: chat.createdAt,
            };
        });
        res.status(200).json(formatted);
    }
    catch (error) {
        next(error);
    }
});
exports.getChats = getChats;
const getPresignedUrl = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { fileNames } = req.body;
        const urls = yield Promise.all(fileNames.map((fileName) => __awaiter(void 0, void 0, void 0, function* () {
            const command = new client_s3_1.PutObjectCommand({
                Bucket: process.env.AWS_BUKCET_NAME,
                Key: fileName,
            });
            const url = yield (0, s3_request_presigner_1.getSignedUrl)(s3Client, command, { expiresIn: 3600 });
            return { url, fileName };
        })));
        res.status(201).json(urls);
    }
    catch (error) {
        next(error);
    }
});
exports.getPresignedUrl = getPresignedUrl;
const deleteForMe = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { chatId } = req.body;
        console.log("chatId ", chatId);
        yield prisma_1.prisma.adminSend.update({
            where: {
                chatId,
                adminId,
            },
            data: {
                deleteForMe: true,
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Chat deleted for you", chatId });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.deleteForMe = deleteForMe;
const deleteAllChats = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { memberId, organizationId } = req.params;
        const adminId = req.id;
        const result = yield prisma_1.prisma.chat.deleteMany({
            where: {
                AND: [
                    {
                        OR: [
                            {
                                adminSend: {
                                    some: {
                                        adminId,
                                    },
                                },
                            },
                            {
                                adminReceive: {
                                    some: {
                                        adminId,
                                    },
                                },
                            },
                        ],
                    },
                    {
                        OR: [
                            {
                                memberSend: {
                                    some: {
                                        MemberId: memberId,
                                    },
                                },
                            },
                            {
                                memberReceive: {
                                    some: {
                                        MemberId: memberId,
                                    },
                                },
                            },
                        ],
                    },
                    {
                        organizationId,
                    },
                ],
            },
        });
        if (result.count === 0) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Not chats found to delete!",
            }));
        }
        res.status(200).json({ success: true, message: "All chats deleted" });
    }
    catch (error) {
        next(error);
    }
});
exports.deleteAllChats = deleteAllChats;
const getRecentChats = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId } = req.params;
        const adminId = req.id;
        const members = yield prisma_1.prisma.memberOrganization.findMany({
            where: { organizationId },
            include: {
                member: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        image: true,
                        chatsReceive: {
                            where: {
                                chat: {
                                    organizationId,
                                    adminSend: { some: {} },
                                },
                            },
                            orderBy: {
                                chat: {
                                    createdAt: "desc",
                                },
                            },
                            take: 1,
                            include: {
                                chat: {
                                    select: {
                                        id: true,
                                        text: true,
                                        status: true,
                                        createdAt: true,
                                    },
                                },
                            },
                        },
                        chatsSend: {
                            where: {
                                chat: {
                                    organizationId,
                                    adminReceive: { some: {} },
                                },
                            },
                            orderBy: {
                                chat: {
                                    createdAt: "desc",
                                },
                            },
                            take: 1,
                            include: {
                                chat: {
                                    select: {
                                        id: true,
                                        text: true,
                                        status: true,
                                        createdAt: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
            take: 20,
        });
        console.log(members);
        const formatted = members
            .map((m) => {
            var _a, _b;
            const lastChatOfMember = (_a = m.member.chatsSend[0]) === null || _a === void 0 ? void 0 : _a.chat;
            const lastChatOfAdmin = (_b = m.member.chatsReceive[0]) === null || _b === void 0 ? void 0 : _b.chat;
            if (lastChatOfMember && !lastChatOfAdmin) {
                return {
                    id: m.member.id,
                    name: m.member.name,
                    email: m.member.email,
                    image: m.member.image,
                    chatId: lastChatOfMember === null || lastChatOfMember === void 0 ? void 0 : lastChatOfMember.id,
                    message: lastChatOfMember === null || lastChatOfMember === void 0 ? void 0 : lastChatOfMember.text,
                    status: lastChatOfMember === null || lastChatOfMember === void 0 ? void 0 : lastChatOfMember.status,
                    createdAt: lastChatOfMember === null || lastChatOfMember === void 0 ? void 0 : lastChatOfMember.createdAt,
                };
            }
            else if (lastChatOfAdmin && !lastChatOfMember) {
                return {
                    id: m.member.id,
                    name: m.member.name,
                    email: m.member.email,
                    image: m.member.image,
                    chatId: lastChatOfAdmin === null || lastChatOfAdmin === void 0 ? void 0 : lastChatOfAdmin.id,
                    message: lastChatOfAdmin === null || lastChatOfAdmin === void 0 ? void 0 : lastChatOfAdmin.text,
                    status: lastChatOfAdmin === null || lastChatOfAdmin === void 0 ? void 0 : lastChatOfAdmin.status,
                    createdAt: lastChatOfAdmin === null || lastChatOfAdmin === void 0 ? void 0 : lastChatOfAdmin.createdAt,
                };
            }
            else if (lastChatOfAdmin && lastChatOfMember) {
                let lastChat = null;
                const isMemberChat = new Date(lastChatOfMember.createdAt).getTime() >
                    new Date(lastChatOfAdmin.createdAt).getTime();
                if (isMemberChat) {
                    lastChat = lastChatOfMember;
                }
                else {
                    lastChat = lastChatOfAdmin;
                }
                return {
                    id: m.member.id,
                    name: m.member.name,
                    email: m.member.email,
                    image: m.member.image,
                    chatId: lastChat === null || lastChat === void 0 ? void 0 : lastChat.id,
                    message: lastChat === null || lastChat === void 0 ? void 0 : lastChat.text,
                    status: lastChat === null || lastChat === void 0 ? void 0 : lastChat.status,
                    createdAt: lastChat === null || lastChat === void 0 ? void 0 : lastChat.createdAt,
                };
            }
            else {
                return;
            }
        })
            .filter((item) => item);
        res.status(200).json(formatted);
    }
    catch (error) {
        console.log(error);
    }
});
exports.getRecentChats = getRecentChats;
