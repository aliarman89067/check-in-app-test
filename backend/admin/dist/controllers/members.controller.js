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
exports.resendInvitation = exports.deletePendingMember = exports.getPendingMembers = exports.addMembers = exports.removePendingMember = exports.removeLeave = exports.updateLeave = exports.getLeave = exports.addLeave = exports.getMembers = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const kafka_1 = require("../utils/kafka");
const getMembers = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId } = req.params;
        const adminId = req.id;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({ statusCode: 400, message: "Organization not found" }));
        }
        const unfilteredMembers = yield prisma_1.prisma.memberOrganization.findMany({
            where: {
                organizationId,
            },
            include: {
                member: {
                    include: {
                        checks: true,
                        projects: true,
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
        });
        const members = unfilteredMembers.map((item) => ({
            id: item.member.id,
            name: item.member.name,
            image: item.member.image,
            email: item.member.email,
            checks: item.member.checks.length,
            projects: item.member.projects.length,
            designation: item.member.info[0].designation,
        }));
        res.send(members);
    }
    catch (error) {
        next(error);
    }
});
exports.getMembers = getMembers;
const addLeave = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { organizationId, memberId, reason } = req.body;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        yield prisma_1.prisma.leave.create({
            data: {
                memberId,
                organizationId,
                reason: (reason === null || reason === void 0 ? void 0 : reason.trim().length) ? reason : "",
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Leave added successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.addLeave = addLeave;
const getLeave = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = yield req.id;
        const { memberId } = req.params;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        const leave = yield prisma_1.prisma.leave.findFirst({
            where: {
                memberId,
                createdAt: {
                    gte: today,
                    lte: tomorrow,
                },
            },
        });
        res.json(leave);
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.getLeave = getLeave;
const updateLeave = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { organizationId, memberId, reason, leaveId } = req.body;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        const leave = yield prisma_1.prisma.leave.findUnique({
            where: {
                id: leaveId,
                memberId,
            },
        });
        if (!leave) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Leave not found",
            }));
        }
        yield prisma_1.prisma.leave.update({
            where: {
                id: leaveId,
                memberId,
            },
            data: {
                reason: (reason === null || reason === void 0 ? void 0 : reason.trim().length) ? reason : "",
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Leave updated successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.updateLeave = updateLeave;
const removeLeave = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { leaveId, memberId } = req.body;
        yield prisma_1.prisma.leave.delete({
            where: {
                id: leaveId,
                memberId,
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Leave removed successfully!" });
    }
    catch (error) {
        next(error);
    }
});
exports.removeLeave = removeLeave;
const removePendingMember = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { memberId, organizationId } = req.params;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 404,
                message: "Member / Organization not found!",
            }));
        }
        const memberOrganization = yield prisma_1.prisma.memberOrganization.findFirst({
            where: {
                memberId: memberId,
                organizationId,
            },
        });
        if (!memberOrganization) {
            return next(new error_1.CustomErrors({
                statusCode: 404,
                message: "Member / Organization not found!",
            }));
        }
        yield prisma_1.prisma.memberOrganization.delete({
            where: {
                id: memberOrganization.id,
            },
        });
        res.status(200).json({
            success: true,
            message: `Member deleted successfully ${memberId}`,
        });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.removePendingMember = removePendingMember;
const addMembers = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { members, organizationId } = req.body;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        for (const member of members) {
            yield prisma_1.prisma.memberPending.deleteMany({
                where: {
                    email: member.email,
                },
            });
            const existingMember = yield prisma_1.prisma.member.findFirst({
                where: {
                    email: member.email,
                    organizations: {
                        some: {
                            organizationId,
                        },
                    },
                },
            });
            if (existingMember) {
                next(new error_1.CustomErrors({
                    statusCode: 400,
                    message: `${member.email} this email is already used in this organization. Please use another email.`,
                }));
                return;
            }
            const existingAdmin = yield prisma_1.prisma.admin.findFirst({
                where: {
                    email: member.email,
                },
            });
            if (existingAdmin) {
                next(new error_1.CustomErrors({
                    statusCode: 400,
                    message: `${member.email} this email is already used as a admin account. Please use another email.`,
                }));
                return;
            }
        }
        const kafkaMessage = {
            organizationId: organization.id,
            organizationName: organization.name,
            organizationImage: organization.imageUrl,
            members: members,
        };
        if (members.length > 0) {
            yield Promise.all(members.map((member) => __awaiter(void 0, void 0, void 0, function* () {
                yield prisma_1.prisma.memberPending.create({
                    data: {
                        organizationId: organization.id,
                        designation: member.designation,
                        email: member.email,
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
            message: "Member added successfully",
            success: true,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.addMembers = addMembers;
const getPendingMembers = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { organizationId } = req.params;
        const admin = prisma_1.prisma.admin.findUnique({
            where: {
                id: adminId,
                organizations: {
                    some: {
                        id: organizationId,
                    },
                },
            },
        });
        if (!admin) {
            return next(new error_1.CustomErrors({
                statusCode: 404,
                message: "Admin / organization not found",
            }));
        }
        const pendingMembers = yield prisma_1.prisma.memberPending.findMany({
            where: {
                organizationId,
                status: "pending",
            },
        });
        res.status(200).json(pendingMembers);
    }
    catch (error) {
        next(error);
    }
});
exports.getPendingMembers = getPendingMembers;
const deletePendingMember = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, organizationId } = req.params;
        yield prisma_1.prisma.memberPending.deleteMany({
            where: {
                email,
                organizationId,
            },
        });
        yield prisma_1.prisma.memberInvitation.deleteMany({
            where: {
                memberEmail: email,
                organizationId,
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Pending member remove successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.deletePendingMember = deletePendingMember;
const resendInvitation = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email, organizationId } = req.body;
        const adminId = req.id;
        const organization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
                adminId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        const memberPending = yield prisma_1.prisma.memberPending.findFirst({
            where: {
                email,
                organizationId,
            },
        });
        if (!memberPending) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Member not valid!",
            }));
        }
        yield prisma_1.prisma.memberInvitation.deleteMany({
            where: {
                memberEmail: email,
                organizationId,
            },
        });
        const kafkaMessage = {
            organizationId: organization.id,
            organizationName: organization.name,
            organizationImage: organization.imageUrl,
            members: [
                { email: memberPending.email, designation: memberPending.designation },
            ],
        };
        yield kafka_1.producer.send({
            topic: "organization-created",
            messages: [
                {
                    value: JSON.stringify(kafkaMessage),
                },
            ],
        });
        res.status(201).json({
            message: "Invitation send successfully",
            success: true,
        });
    }
    catch (error) {
        next(error);
    }
});
exports.resendInvitation = resendInvitation;
