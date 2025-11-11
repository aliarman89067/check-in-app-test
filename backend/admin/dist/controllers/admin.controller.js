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
exports.IPSettings = exports.updateIPRules = exports.allowAnyWhere = exports.updateAdmin = exports.getChatMembers = exports.updateSocket = exports.getOrganizationStates = exports.getPresignedUrl = exports.deleteOrganization = exports.updateOrganization = exports.createOrganization = exports.getOrganization = exports.getOrganizations = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const kafka_1 = require("../utils/kafka");
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const schema_1 = require("../utils/schema");
const s3Client = new client_s3_1.S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY,
        secretAccessKey: process.env.AWS_SECRET_KEY,
    },
});
const getOrganizations = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const organizations = yield prisma_1.prisma.organization.findMany({
            where: {
                adminId,
            },
        });
        res.status(200).json({ organizations });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.getOrganizations = getOrganizations;
const getOrganization = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId } = req.params;
        const { isMember } = req.query;
        let include = {};
        if (isMember) {
            include = {
                members: {
                    include: {
                        member: {
                            select: {
                                id: true,
                                name: true,
                                image: true,
                                email: true,
                            },
                        },
                    },
                },
            };
        }
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
            },
            include,
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found",
            }));
        }
        res.status(200).json({ organization });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.getOrganization = getOrganization;
const createOrganization = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const data = req.body;
        const adminId = req.id;
        const existingOrganization = yield prisma_1.prisma.organization.findFirst({
            where: {
                name: data.organizationName,
            },
        });
        if (existingOrganization) {
            next(new error_1.CustomErrors({
                statusCode: 400,
                message: "This name already taken",
            }));
            return;
        }
        const memberEmails = data.members.map((item) => item.email);
        for (const email of memberEmails) {
            const existingAdmin = yield prisma_1.prisma.admin.findFirst({
                where: {
                    email,
                },
            });
            if (existingAdmin) {
                next(new error_1.CustomErrors({
                    statusCode: 400,
                    message: `${email} this email is already used as a admin account. Please use another email.`,
                }));
                return;
            }
        }
        const organization = yield prisma_1.prisma.organization.create({
            data: {
                name: data.organizationName,
                imageUrl: data.organizationImage,
                adminId,
            },
        });
        const kafkaMessage = {
            organizationId: organization.id,
            organizationName: organization.name,
            organizationImage: organization.imageUrl,
            members: data.members,
        };
        if (memberEmails.length > 0) {
            yield Promise.all(data.members.map((member) => __awaiter(void 0, void 0, void 0, function* () {
                yield prisma_1.prisma.memberPending.create({
                    data: {
                        organizationId: organization.id,
                        email: member.email,
                        designation: member.designation,
                        status: "pending",
                    },
                });
            })));
            yield kafka_1.producer.send({
                topic: "organization-created",
                messages: [
                    {
                        value: JSON.stringify(kafkaMessage),
                    },
                ],
            });
        }
        res.status(201).json({
            message: "Organization created successfully",
            organizationId: organization.id,
        });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.createOrganization = createOrganization;
const updateOrganization = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { imageUrl, name, organizationId } = req.body;
        const organization = yield prisma_1.prisma.organization.update({
            where: {
                id: organizationId,
                adminId,
            },
            data: {
                imageUrl,
                name,
            },
        });
        res.status(200).json(organization);
    }
    catch (error) {
        next(error);
    }
});
exports.updateOrganization = updateOrganization;
const deleteOrganization = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () { });
exports.deleteOrganization = deleteOrganization;
const getPresignedUrl = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { fileName } = req.params;
        const command = new client_s3_1.PutObjectCommand({
            Bucket: process.env.AWS_BUKCET_NAME,
            Key: fileName,
        });
        const url = yield (0, s3_request_presigner_1.getSignedUrl)(s3Client, command, { expiresIn: 3600 });
        res.status(201).json({ message: "Presigned URL generated", url });
    }
    catch (error) {
        next(error);
    }
});
exports.getPresignedUrl = getPresignedUrl;
const getOrganizationStates = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId } = req.params;
        const adminId = req.id;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
            },
            select: {
                projects: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
                checks: {
                    select: {
                        id: true,
                        isCheckInLate: true,
                    },
                },
                memberPending: {
                    where: {
                        status: "pending",
                    },
                    select: {
                        id: true,
                    },
                },
                members: {
                    select: {
                        id: true,
                    },
                },
            },
        });
        const members = (organization === null || organization === void 0 ? void 0 : organization.members.length) || 0;
        const pendingMembers = (organization === null || organization === void 0 ? void 0 : organization.memberPending.length) || 0;
        const projects = (organization === null || organization === void 0 ? void 0 : organization.projects.length) || 0;
        const pendingProjects = (organization === null || organization === void 0 ? void 0 : organization.projects.filter((project) => project.status === "Pending" || project.status === "Working").length) || 0;
        const checks = (organization === null || organization === void 0 ? void 0 : organization.checks.length) || 0;
        const checkInLate = (organization === null || organization === void 0 ? void 0 : organization.checks.filter((check) => check.isCheckInLate).length) || 0;
        const checkInOnTime = (organization === null || organization === void 0 ? void 0 : organization.checks.filter((check) => !check.isCheckInLate).length) || 0;
        const chats = 0;
        const unreadChats = 0;
        res.status(200).json({
            members,
            pendingMembers,
            projects,
            pendingProjects,
            checks,
            checkInLate,
            checkInOnTime,
            chats,
            unreadChats,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.getOrganizationStates = getOrganizationStates;
const updateSocket = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { socketId } = req.body;
        const adminId = req.id;
        yield prisma_1.prisma.admin.update({
            where: {
                id: adminId,
            },
            data: {
                socketId,
            },
        });
        res.status(200).json({ success: true, message: "Socket Id updated" });
    }
    catch (error) {
        next(error);
    }
});
exports.updateSocket = updateSocket;
const getChatMembers = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { organizationId } = req.params;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
            include: {
                members: {
                    include: {
                        member: {
                            omit: {
                                password: true,
                            },
                            include: {
                                info: {
                                    where: {
                                        organizationId,
                                    },
                                    select: {
                                        designation: true,
                                    },
                                },
                            },
                        },
                    },
                },
                admin: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        image: true,
                        socketId: true,
                    },
                },
            },
        });
        const members = organization === null || organization === void 0 ? void 0 : organization.members.map((member) => ({
            id: member.member.id,
            name: member.member.name,
            email: member.member.email,
            image: member.member.image,
            designation: member.member.info[0].designation,
            socketId: member.member.socketId,
        }));
        res.status(200).json({ members, admin: organization === null || organization === void 0 ? void 0 : organization.admin });
    }
    catch (error) {
        next(error);
    }
});
exports.getChatMembers = getChatMembers;
const updateAdmin = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { image, name } = req.body;
        const admin = yield prisma_1.prisma.admin.update({
            where: {
                id: adminId,
            },
            data: {
                image,
                name,
            },
        });
        const data = {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            image: admin.image,
            role: "admin",
            createdAt: admin.createdAt,
        };
        res.status(200).json(data);
    }
    catch (error) {
        next(error);
    }
});
exports.updateAdmin = updateAdmin;
const allowAnyWhere = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { organizationId } = req.body;
        yield prisma_1.prisma.organization.update({
            where: {
                id: organizationId,
                adminId,
            },
            data: {
                ipRule: "ANYWHERE",
            },
        });
        res.json({ success: true, message: "IP settings updated successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.allowAnyWhere = allowAnyWhere;
const updateIPRules = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { ips, rules, organizationId } = req.body;
        rules.forEach((rule) => {
            const isValidRule = schema_1.RULES.find((item) => item.rule === rule.rule && item.label === rule.label);
            if (!isValidRule) {
                return next(new error_1.CustomErrors({
                    statusCode: 400,
                    message: "Provided rule is not valid. Please try again!",
                }));
            }
        });
        yield prisma_1.prisma.organization.update({
            where: {
                id: organizationId,
                adminId,
            },
            data: {
                ipRule: "LIMITED",
                ips,
                rules: rules.map((item) => item.rule),
            },
        });
        res
            .status(200)
            .json({ sucess: true, message: "IP settings updated successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.updateIPRules = updateIPRules;
const IPSettings = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { organizationId } = req.params;
        const ipSettings = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
            select: {
                ipRule: true,
                ips: true,
                rules: true,
            },
        });
        res.status(200).json(ipSettings);
    }
    catch (error) {
        next(error);
    }
});
exports.IPSettings = IPSettings;
