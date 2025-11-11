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
exports.updateMember = exports.getPresignedUrl = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const prisma_1 = require("../utils/prisma");
const ip_permissions_1 = require("../utils/ip-permissions");
const s3Client = new client_s3_1.S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY,
        secretAccessKey: process.env.AWS_SECRET_KEY,
    },
});
const getPresignedUrl = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { fileName } = req.params;
        const command = new client_s3_1.PutObjectCommand({
            Bucket: process.env.AWS_BUKCET_NAME,
            Key: fileName,
        });
        const url = yield (0, s3_request_presigner_1.getSignedUrl)(s3Client, command, { expiresIn: 3600 });
        res.status(201).json({ url });
    }
    catch (error) {
        next(error);
    }
});
exports.getPresignedUrl = getPresignedUrl;
const updateMember = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { image, name, organizationId } = req.body;
        yield (0, ip_permissions_1.checkIPPermission)({
            req,
            next,
            organizationId,
            rule: "UPDATEMEMBERPROFILE",
        });
        const memberId = req.id;
        const member = yield prisma_1.prisma.member.update({
            where: {
                id: memberId,
            },
            data: {
                name,
                image,
            },
        });
        const data = {
            id: member.id,
            name: member.name,
            email: member.email,
            image: member.image,
            role: "member",
            createdAt: member.createdAt,
        };
        res.status(200).json(data);
    }
    catch (error) {
        next(error);
    }
});
exports.updateMember = updateMember;
