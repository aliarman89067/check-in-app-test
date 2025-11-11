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
exports.getProjectsMonthlyAnalytics = exports.getProjectsAnalytics = exports.reAssignProjects = exports.completeProject = exports.deleteProjects = exports.getProjects = exports.getProject = exports.updateProject = exports.createProject = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const date_fns_1 = require("date-fns");
const createProject = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { members, organizationId, title, description, deadline, tags } = req.body;
        yield Promise.all(members.map((memberId) => __awaiter(void 0, void 0, void 0, function* () {
            try {
                return yield prisma_1.prisma.member.findUnique({
                    where: {
                        id: memberId,
                    },
                });
            }
            catch (error) {
                console.log(error);
                return next(new error_1.CustomErrors({
                    statusCode: 400,
                    message: "Please add valid members and try again!",
                }));
            }
        })));
        const isOrganization = yield prisma_1.prisma.organization.findUnique({
            where: {
                id: organizationId,
            },
        });
        if (!isOrganization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        const project = yield prisma_1.prisma.project.create({
            data: {
                organizationId,
                title,
                description,
                tags,
                percentage: 0,
                deadline: new Date(deadline),
                status: "Pending",
            },
        });
        yield Promise.all(members.map((memberId) => __awaiter(void 0, void 0, void 0, function* () {
            return yield prisma_1.prisma.memberProject.create({
                data: {
                    projectId: project.id,
                    memberId,
                },
            });
        })));
        res
            .status(201)
            .json({ success: true, message: "Project assigned successfully" });
    }
    catch (error) {
        console.log(error);
        next(new error_1.CustomErrors({ statusCode: 500, message: "Something went wrong!" }));
    }
});
exports.createProject = createProject;
const updateProject = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { projectId, members, organizationId, title, description, deadline, tags, status, percentage, } = req.body;
        yield Promise.all(members.map((memberId) => __awaiter(void 0, void 0, void 0, function* () {
            try {
                return yield prisma_1.prisma.member.findUnique({
                    where: {
                        id: memberId,
                        organizations: {
                            some: {
                                id: organizationId,
                            },
                        },
                    },
                });
            }
            catch (error) {
                console.log(error);
                return next(new error_1.CustomErrors({
                    statusCode: 400,
                    message: "Please add valid members and try again!",
                }));
            }
        })));
        yield prisma_1.prisma.project.update({
            where: {
                id: projectId,
            },
            data: {
                title,
                description,
                deadline: new Date(deadline),
                tags,
                status,
                percentage,
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Project updated successfully" });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.updateProject = updateProject;
const getProject = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { projectId } = req.params;
        const project = yield prisma_1.prisma.project.findUnique({
            where: {
                id: projectId,
            },
            include: {
                members: {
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
            },
        });
        if (!project) {
            return next(new error_1.CustomErrors({ statusCode: 404, message: "No project found!" }));
        }
        res.status(200).json(project);
    }
    catch (error) {
        next(error);
    }
});
exports.getProject = getProject;
const getProjects = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const adminId = req.id;
        const { recent } = req.query;
        const { organizationId: id } = req.params;
        let organization = null;
        if (recent) {
            organization = yield prisma_1.prisma.organization.findFirst({
                where: {
                    id,
                    adminId,
                },
                include: {
                    projects: {
                        where: {
                            status: {
                                in: ["Working", "Pending"],
                            },
                        },
                        include: {
                            members: {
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
                        },
                        take: 3,
                    },
                },
            });
        }
        else {
            organization = yield prisma_1.prisma.organization.findFirst({
                where: {
                    id,
                    adminId,
                },
                include: {
                    projects: {
                        include: {
                            members: {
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
                        },
                    },
                },
            });
        }
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 404,
                message: "Organizaton not found. Please try again later!",
            }));
        }
        const filteredData = organization.projects.map((item) => {
            return {
                id: item.id,
                title: item.title,
                description: item.description,
                tags: item.tags,
                percentage: item.percentage,
                status: item.status,
                startDate: item.startDate,
                deadLine: item.deadline,
                members: item.members.map((i) => i.member),
                createdAt: item.createdAt,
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
        console.log(error);
        next(error);
    }
});
exports.getProjects = getProjects;
const deleteProjects = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { projectIds } = req.body;
        console.log(projectIds);
        yield prisma_1.prisma.project.deleteMany({
            where: {
                id: { in: projectIds },
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Project(s) Deleted successfully" });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.deleteProjects = deleteProjects;
const completeProject = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const id = req.body.id;
        yield prisma_1.prisma.project.update({
            where: {
                id,
            },
            data: {
                status: "Completed",
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Project status change to complete" });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.completeProject = completeProject;
const reAssignProjects = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { projectIds } = req.body;
        if (!projectIds || projectIds.length < 1) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Project Id(s) is required!",
            }));
        }
        yield prisma_1.prisma.project.updateMany({
            where: {
                id: {
                    in: projectIds,
                },
            },
            data: {
                status: "Pending",
                percentage: 0,
            },
        });
        res
            .status(201)
            .json({ success: true, message: "Project Re assigned successfully" });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.reAssignProjects = reAssignProjects;
const getProjectsAnalytics = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { duration } = req.query;
        const { organizationId } = req.params;
        let durationAgo = new Date();
        const now = new Date();
        if (duration === "week") {
            durationAgo = (0, date_fns_1.subWeeks)(now, 1);
        }
        else if (duration === "1 month") {
            durationAgo = (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(now, 1));
        }
        else if (duration === "3 month") {
            durationAgo = (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(now, 3));
        }
        else if (duration === "7 month") {
            durationAgo = (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(now, 7));
        }
        else if (duration === "year") {
            durationAgo = (0, date_fns_1.subYears)(now, 1);
        }
        const projects = yield prisma_1.prisma.project.findMany({
            where: {
                organizationId,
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
            select: {
                id: true,
                createdAt: true,
                status: true,
            },
        });
        const map = new Map();
        const totalDiff = (0, date_fns_1.differenceInDays)(now, durationAgo);
        for (let i = totalDiff; i >= 0; i--) {
            const d = (0, date_fns_1.subDays)(now, i);
            const date = d.toLocaleDateString("sv-SE");
            const filteredProjects = projects.filter((item) => {
                const projectDate = new Date(item.createdAt).toLocaleDateString("sv-SE");
                return projectDate === date;
            });
            if (!map.has(date)) {
                map.set(date, {
                    ids: filteredProjects.map((project) => project.id),
                    assigned: filteredProjects.length,
                    completed: filteredProjects.filter((project) => project.status === "Completed").length,
                    date: date,
                });
            }
        }
        const result = [...map.values()];
        res.status(200).json(result);
    }
    catch (error) {
        next(error);
    }
});
exports.getProjectsAnalytics = getProjectsAnalytics;
const getProjectsMonthlyAnalytics = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { duration } = req.query;
        const { organizationId } = req.params;
        const adminId = req.id;
        const admin = yield prisma_1.prisma.admin.findUnique({
            where: {
                id: adminId,
            },
        });
        if (!admin) {
            return next(new error_1.CustomErrors({ statusCode: 401, message: "Unauthorized user!" }));
        }
        const now = new Date();
        const endDate = (0, date_fns_1.endOfMonth)(now);
        let durationAgo = now;
        if (duration === "3 months") {
            durationAgo = (0, date_fns_1.subMonths)(now, 3);
        }
        else if (duration === "7 months") {
            durationAgo = (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(now, 7));
        }
        else {
            durationAgo = (0, date_fns_1.startOfMonth)((0, date_fns_1.subMonths)(now, 12));
        }
        const projects = yield prisma_1.prisma.project.findMany({
            where: {
                organizationId,
                createdAt: {
                    gte: durationAgo,
                    lte: endDate,
                },
            },
        });
        const monthNames = [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
        ];
        const map = new Map();
        const diffInDays = (0, date_fns_1.differenceInMonths)(endDate, durationAgo);
        for (let i = 1; i <= diffInDays; i++) {
            const monthData = (0, date_fns_1.subMonths)(endDate, diffInDays - i);
            const month = monthNames[monthData.getMonth()];
            const filteredProjects = projects.filter((project) => {
                const projectDate = new Date(project.createdAt);
                return (projectDate.getMonth() === monthData.getMonth() &&
                    projectDate.getFullYear() === monthData.getFullYear());
            });
            if (!map.has(month)) {
                map.set(month, {
                    month,
                    assigned: filteredProjects.length,
                    completed: filteredProjects.filter((project) => project.status === "Completed").length,
                });
            }
        }
        res.send(Array.from(map.values()));
    }
    catch (error) {
        next(error);
    }
});
exports.getProjectsMonthlyAnalytics = getProjectsMonthlyAnalytics;
