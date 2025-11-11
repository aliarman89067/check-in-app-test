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
exports.completeProject = exports.updateProject = exports.getProjects = exports.getProjectAnalytics = void 0;
const date_fns_1 = require("date-fns");
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const ip_permissions_1 = require("../utils/ip-permissions");
const getProjectAnalytics = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId } = req.params;
        const { duration } = req.query;
        const now = new Date();
        let durationAgo = now;
        if (duration === "week") {
            durationAgo = (0, date_fns_1.subDays)(now, 7);
        }
        else if (duration === "month") {
            durationAgo = (0, date_fns_1.subMonths)(now, 1);
        }
        else if (duration === "year") {
            durationAgo = (0, date_fns_1.subYears)(now, 1);
        }
        const projects = yield prisma_1.prisma.project.findMany({
            where: {
                organizationId,
                members: {
                    every: {
                        memberId,
                    },
                },
                AND: [
                    {
                        createdAt: {
                            gte: durationAgo,
                        },
                    },
                    {
                        createdAt: {
                            lte: now,
                        },
                    },
                ],
            },
            select: { id: true, status: true },
        });
        const totalNumber = projects.length;
        const obtainNumber = projects.filter((project) => project.status === "Completed").length;
        res.status(200).json({ totalNumber, obtainNumber });
    }
    catch (error) {
        next(error);
    }
});
exports.getProjectAnalytics = getProjectAnalytics;
const getProjects = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { limit } = req.query;
        const { organizationId } = req.params;
        const memberId = req.id;
        const projects = yield prisma_1.prisma.project.findMany({
            where: {
                organizationId,
                members: {
                    some: {
                        memberId,
                    },
                },
            },
            include: {
                members: {
                    include: {
                        member: {
                            select: { id: true, name: true, email: true, image: true },
                        },
                    },
                },
            },
            take: limit ? Number(limit) : 20,
            orderBy: {
                createdAt: "desc",
            },
        });
        const filteredData = projects.map((project) => {
            return {
                id: project.id,
                organizationId: project.organizationId,
                title: project.title,
                description: project.description,
                tags: project.tags,
                percentage: project.percentage,
                status: project.status,
                startDate: project.startDate,
                deadLine: project.deadline,
                createdAt: project.createdAt,
                updatedAt: project.updatedAt,
                members: project.members.map((item) => {
                    return {
                        id: item.member.id,
                        name: item.member.name,
                        email: item.member.email,
                        image: item.member.image,
                    };
                }),
            };
        });
        const pendingProjects = filteredData
            .filter((project) => project.status === "Pending" || project.status === "Working")
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const completedProjects = filteredData
            .filter((project) => project.status === "Completed")
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        res.status(200).json({ pendingProjects, completedProjects });
    }
    catch (error) {
        next(error);
    }
});
exports.getProjects = getProjects;
const updateProject = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { organizationId, percentage, projectId, status } = req.body;
        yield (0, ip_permissions_1.checkIPPermission)({
            req,
            next,
            organizationId,
            rule: "PROJECTUPDATE",
        });
        const memberId = req.id;
        const project = yield prisma_1.prisma.project.findUnique({
            where: {
                id: projectId,
                organizationId,
                members: {
                    some: {
                        memberId,
                    },
                },
            },
        });
        if (!project) {
            return next(new error_1.CustomErrors({ statusCode: 404, message: "Project not found!" }));
        }
        yield prisma_1.prisma.project.update({
            where: {
                id: projectId,
                organizationId,
                members: {
                    some: {
                        memberId,
                    },
                },
            },
            data: {
                percentage,
                status,
            },
        });
        res
            .status(200)
            .json({ message: "Project updated successfully", success: true });
    }
    catch (error) {
        next(error);
    }
});
exports.updateProject = updateProject;
const completeProject = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId, projectId } = req.body;
        yield (0, ip_permissions_1.checkIPPermission)({
            req,
            next,
            organizationId,
            rule: "PROJECTUPDATE",
        });
        const project = yield prisma_1.prisma.project.findUnique({
            where: {
                id: projectId,
                organizationId,
                members: {
                    some: {
                        memberId,
                    },
                },
            },
        });
        if (!project) {
            return next(new error_1.CustomErrors({ statusCode: 404, message: "Project not found!" }));
        }
        yield prisma_1.prisma.project.update({
            where: {
                id: projectId,
                organizationId,
                members: {
                    some: {
                        memberId,
                    },
                },
            },
            data: {
                status: "Completed",
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Project completed successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.completeProject = completeProject;
