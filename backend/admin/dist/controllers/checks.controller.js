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
exports.getCheckAttendance = exports.getChecksMonthlyAnalytics = exports.getChecksAnalytics = exports.getChecksSettings = exports.setCheckInCheckOut = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const date_fns_1 = require("date-fns");
const setCheckInCheckOut = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { checkIn, checkOut, organizationId, gracePeriod } = req.body;
        let isGracePeriod = false;
        if (gracePeriod && !isNaN(gracePeriod) && gracePeriod > 0) {
            isGracePeriod = true;
        }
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
        const organizationSettings = yield prisma_1.prisma.organizationSettings.findFirst({
            where: {
                organizationId,
            },
        });
        if (!organizationSettings) {
            yield prisma_1.prisma.organizationSettings.create({
                data: {
                    organizationId,
                    gracePeriod: isGracePeriod ? gracePeriod : null,
                    checkInTime: Object.assign({}, checkIn),
                    checkOutTime: Object.assign({}, checkOut),
                },
            });
        }
        else {
            yield prisma_1.prisma.organizationSettings.update({
                where: {
                    organizationId,
                },
                data: {
                    gracePeriod: isGracePeriod ? gracePeriod : null,
                    checkInTime: Object.assign({}, checkIn),
                    checkOutTime: Object.assign({}, checkOut),
                },
            });
        }
        res
            .status(201)
            .json({ success: true, message: "Check in/out updated successfully" });
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.setCheckInCheckOut = setCheckInCheckOut;
const getChecksSettings = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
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
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Organization not found!",
            }));
        }
        const checksSettings = yield prisma_1.prisma.organizationSettings.findFirst({
            where: {
                organizationId,
            },
            select: {
                checkInTime: true,
                checkOutTime: true,
                gracePeriod: true,
            },
        });
        res.status(200).json(checksSettings);
    }
    catch (error) {
        console.log(error);
        next(error);
    }
});
exports.getChecksSettings = getChecksSettings;
const getChecksAnalytics = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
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
        const checks = yield prisma_1.prisma.check.findMany({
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
                type: true,
                isCheckInLate: true,
            },
        });
        const map = new Map();
        const totalDiff = (0, date_fns_1.differenceInDays)(now, durationAgo);
        for (let i = totalDiff; i >= 0; i--) {
            const d = (0, date_fns_1.subDays)(now, i);
            const date = d.toLocaleDateString("sv-SE");
            const filteredChecks = checks.filter((item) => {
                const checkDate = new Date(item.createdAt).toLocaleDateString("sv-SE");
                return checkDate === date;
            });
            if (!map.has(date)) {
                map.set(date, {
                    ids: filteredChecks.map((check) => check.id),
                    onTime: filteredChecks.filter((item) => !item.isCheckInLate).length,
                    late: filteredChecks.filter((item) => item.isCheckInLate).length,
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
exports.getChecksAnalytics = getChecksAnalytics;
const getChecksMonthlyAnalytics = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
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
        const checks = yield prisma_1.prisma.check.findMany({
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
            const filteredChecks = checks.filter((check) => {
                const checkDate = new Date(check.createdAt);
                return (checkDate.getMonth() === monthData.getMonth() &&
                    checkDate.getFullYear() === monthData.getFullYear());
            });
            if (!map.has(month)) {
                map.set(month, {
                    month,
                    late: filteredChecks.filter((check) => check.isCheckInLate).length,
                    onTime: filteredChecks.filter((check) => !check.isCheckInLate).length,
                });
            }
        }
        res.send(Array.from(map.values()));
    }
    catch (error) {
        next(error);
    }
});
exports.getChecksMonthlyAnalytics = getChecksMonthlyAnalytics;
const getCheckAttendance = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { duration, selectedMember } = req.query;
        const { organizationId } = req.params;
        const adminId = req.id;
        const now = new Date();
        let durationAgo = new Date();
        if (duration === "this week") {
            durationAgo = (0, date_fns_1.startOfWeek)(now, { weekStartsOn: 1 });
        }
        else if (duration === "this month") {
            durationAgo = (0, date_fns_1.startOfMonth)(now);
        }
        else if (duration === "this year") {
            durationAgo = (0, date_fns_1.startOfYear)(now);
        }
        let checks = null;
        if (selectedMember === "all") {
            checks = yield prisma_1.prisma.check.findMany({
                where: {
                    organizationId,
                    createdAt: {
                        gte: durationAgo,
                        lte: now,
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
                select: {
                    id: true,
                    type: true,
                    createdAt: true,
                    checkInTime: true,
                    checkOutTime: true,
                    isCheckInLate: true,
                    isCheckOutEarly: true,
                    checkInDifference: true,
                    checkOutDifference: true,
                    checkInMessage: true,
                    checkOutMessage: true,
                    isGrace: true,
                },
            });
        }
        else {
            checks = yield prisma_1.prisma.check.findMany({
                where: {
                    organizationId,
                    member: {
                        email: selectedMember,
                    },
                    createdAt: {
                        gte: durationAgo,
                        lte: now,
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
                select: {
                    id: true,
                    type: true,
                    createdAt: true,
                    checkInTime: true,
                    checkOutTime: true,
                    isCheckInLate: true,
                    isCheckOutEarly: true,
                    checkInDifference: true,
                    checkOutDifference: true,
                    checkInMessage: true,
                    checkOutMessage: true,
                    isGrace: true,
                },
            });
        }
        let leaves = null;
        if (selectedMember === "all") {
            leaves = yield prisma_1.prisma.leave.findMany({
                where: {
                    organizationId,
                    createdAt: {
                        gte: durationAgo,
                        lte: now,
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            });
        }
        else {
            leaves = yield prisma_1.prisma.leave.findMany({
                where: {
                    organizationId,
                    member: {
                        email: selectedMember,
                    },
                    createdAt: {
                        gte: durationAgo,
                        lte: now,
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            });
        }
        const map = new Map();
        const diffInDays = (0, date_fns_1.differenceInDays)(now, durationAgo);
        for (let i = diffInDays; i >= 0; i--) {
            const d = (0, date_fns_1.subDays)(now, i);
            const date = d.toLocaleDateString("sv-SE");
            const checksForDate = checks.filter((check) => new Date(check.createdAt).toLocaleDateString("sv-SE") === date);
            const leavesForDate = leaves.filter((leave) => new Date(leave.createdAt).toLocaleDateString("sv-SE") === date);
            const data = [
                ...checksForDate,
                ...leavesForDate.map((l) => (Object.assign(Object.assign({}, l), { type: "Leave" }))),
            ];
            map.set(date, data.length > 0 ? data : null);
        }
        const result = Array.from(map.values()).flatMap((item) => item);
        res.status(200).json(result);
    }
    catch (error) {
        next(error);
    }
});
exports.getCheckAttendance = getCheckAttendance;
