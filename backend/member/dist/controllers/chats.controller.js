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
exports.deleteAllChats = exports.deleteForMe = exports.getPresignedUrl = exports.getChats = void 0;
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
        const memberId = req.id;
        const { memberId: id, isAdmin, organizationId } = req.params;
        let chats = null;
        if (isAdmin === "true") {
            chats = yield prisma_1.prisma.chat.findMany({
                where: {
                    AND: [
                        // Must involve this admin
                        {
                            OR: [
                                {
                                    memberSend: {
                                        some: {
                                            MemberId: memberId,
                                            deleteForMe: false,
                                        },
                                    },
                                    deleteForEveryone: false,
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
                        // Must involve this member
                        {
                            OR: [
                                {
                                    adminSend: {
                                        some: {
                                            adminId: id,
                                        },
                                    },
                                },
                                {
                                    adminReceive: {
                                        some: {
                                            adminId: id,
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
        }
        else {
            chats = yield prisma_1.prisma.chat.findMany({
                where: {
                    AND: [
                        // Must involve this admin
                        {
                            OR: [
                                {
                                    memberSend: {
                                        some: {
                                            MemberId: memberId,
                                            deleteForMe: false,
                                        },
                                    },
                                    deleteForEveryone: false,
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
                        // Must involve this member
                        {
                            OR: [
                                {
                                    memberSend: {
                                        some: {
                                            MemberId: id,
                                        },
                                    },
                                },
                                {
                                    memberReceive: {
                                        some: {
                                            MemberId: id,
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
        }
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
                files: chat.files,
                images: chat.images,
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
        const memberId = req.id;
        const { chatId } = req.body;
        console.log("chatId ", chatId);
        yield prisma_1.prisma.memberSend.update({
            where: {
                chatId,
                MemberId: memberId,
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
        const { memberId, isAdmin, organizationId } = req.params;
        const id = req.id;
        if (isAdmin === "false") {
            const result = yield prisma_1.prisma.chat.deleteMany({
                where: {
                    AND: [
                        {
                            OR: [
                                {
                                    memberSend: {
                                        some: {
                                            MemberId: id,
                                        },
                                    },
                                },
                                {
                                    memberReceive: {
                                        some: {
                                            MemberId: id,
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
                    message: "No chats found to delete!",
                }));
            }
        }
        else if (isAdmin === "true") {
            const result = yield prisma_1.prisma.chat.deleteMany({
                where: {
                    AND: [
                        {
                            OR: [
                                {
                                    memberSend: {
                                        some: {
                                            MemberId: id,
                                        },
                                    },
                                },
                                {
                                    memberReceive: {
                                        some: {
                                            MemberId: id,
                                        },
                                    },
                                },
                            ],
                        },
                        {
                            OR: [
                                {
                                    adminSend: {
                                        some: {
                                            adminId: memberId,
                                        },
                                    },
                                },
                                {
                                    adminReceive: {
                                        some: {
                                            adminId: memberId,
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
                    message: "No chats found to delete!",
                }));
            }
        }
        else {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "User role is not valid!",
            }));
        }
        res.status(200).json({ success: true, message: "All chats deleted" });
    }
    catch (error) {
        next(error);
    }
});
exports.deleteAllChats = deleteAllChats;
