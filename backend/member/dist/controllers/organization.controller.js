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
exports.updateSocket = exports.getChatMembers = exports.getOrganization = exports.getAnalyticsCount = exports.getOrganizations = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
// Get Member organizations
const getOrganizations = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const id = req.id;
        const member = yield prisma_1.prisma.member.findUnique({
            where: {
                id,
            },
            include: {
                organizations: {
                    include: {
                        organization: {
                            select: {
                                id: true,
                                name: true,
                                imageUrl: true,
                                createdAt: true,
                            },
                        },
                    },
                },
            },
        });
        if (!member || !member.organizations || member.organizations.length === 0) {
            next(new error_1.CustomErrors({ statusCode: 404, message: "Member not valid!" }));
            return;
        }
        const organizations = member.organizations.map((item) => item.organization);
        res.status(200).json({ organizations: organizations });
    }
    catch (error) {
        next(error);
    }
});
exports.getOrganizations = getOrganizations;
const getAnalyticsCount = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId } = req.params;
        const memberId = req.id;
        const member = yield prisma_1.prisma.member.findUnique({
            where: {
                id: memberId,
                organizations: {
                    some: {
                        organizationId,
                    },
                },
            },
            include: {
                leaves: {
                    select: {
                        id: true,
                    },
                },
                checks: {
                    select: {
                        isCheckInLate: true,
                    },
                },
                projects: {
                    select: {
                        project: {
                            select: {
                                status: true,
                            },
                        },
                    },
                },
            },
        });
        if (!member) {
            return next(new error_1.CustomErrors({ statusCode: 404, message: "Member not found!" }));
        }
        const projects = member.projects.length;
        const pendingProjects = member.projects.filter((project) => project.project.status === "Pending").length;
        const checkIn = member.checks.length;
        const lateCheckIn = member.checks.filter((check) => check.isCheckInLate).length;
        const totalAttendance = member.checks.length + member.leaves.length;
        const attendance = member.checks.length;
        // TODO update this to proper chat logic after completed chat feature
        const chats = 0;
        const unreadChats = 0;
        res.status(200).json({
            projects,
            pendingProjects,
            checkIn,
            lateCheckIn,
            totalAttendance,
            attendance,
            chats,
            unreadChats,
        });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.getAnalyticsCount = getAnalyticsCount;
const getOrganization = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId } = req.params;
        const memberId = req.id;
        const member = yield prisma_1.prisma.member.findUnique({
            where: {
                id: memberId,
            },
        });
        if (!member) {
            return next(new error_1.CustomErrors({ statusCode: 400, message: "Member not found!" }));
        }
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        res.status(200).json({ organization });
    }
    catch (error) {
        next(error);
    }
});
exports.getOrganization = getOrganization;
const getChatMembers = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId } = req.params;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
            },
            include: {
                members: {
                    include: {
                        member: {
                            omit: { password: true },
                            include: {
                                info: {
                                    where: { organizationId },
                                    select: { designation: true },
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
        const members = organization === null || organization === void 0 ? void 0 : organization.members.filter((member) => member.member.id !== memberId).map((member) => ({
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
const updateSocket = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { socketId } = req.body;
        const memberId = req.id;
        yield prisma_1.prisma.member.update({
            where: {
                id: memberId,
            },
            data: {
                socketId,
            },
        });
        res
            .status(200)
            .json({ message: "Socket id updated successfully", success: true });
    }
    catch (error) {
        next(error);
    }
});
exports.updateSocket = updateSocket;
