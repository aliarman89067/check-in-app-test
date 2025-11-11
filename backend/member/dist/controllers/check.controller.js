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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getChecks = exports.getAttendance = exports.getChecksAndAttendance = exports.getCheck = exports.checkInOut = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const dayjs_1 = __importDefault(require("dayjs"));
const date_fns_1 = require("date-fns");
const ip_permissions_1 = require("../utils/ip-permissions");
// Member Check In / Out
const checkInOut = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId, message, checkInDate } = req.body;
        yield (0, ip_permissions_1.checkIPPermission)({ req, next, organizationId, rule: "CHECKINOUT" });
        const checkSettings = yield prisma_1.prisma.organizationSettings.findFirst({
            where: {
                organizationId,
            },
        });
        if (!checkSettings) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "You're organization dont have any check in/out settings.",
            }));
        }
        const lastCheck = yield prisma_1.prisma.check.findFirst({
            where: {
                memberId,
                organizationId,
            },
            orderBy: {
                createdAt: "desc",
            },
            take: 1,
        });
        let type = "checkIn";
        const now = (0, dayjs_1.default)(checkInDate);
        let hour = 0;
        let minute = 0;
        let expectedTime = (0, dayjs_1.default)();
        let diffInMinutes = 0;
        let isLate = false;
        let isEarly = false;
        if (!lastCheck || lastCheck.type === "CheckOut") {
            hour = (checkSettings === null || checkSettings === void 0 ? void 0 : checkSettings.checkInTime)
                .checkInHour;
            minute = (checkSettings === null || checkSettings === void 0 ? void 0 : checkSettings.checkInTime)
                .checkInMinute;
            expectedTime = (0, dayjs_1.default)().hour(hour).minute(minute).second(0);
            isLate = false;
            let isGrace = false;
            if (now.isBefore(expectedTime)) {
                isLate = false;
                console.log("ON TIME");
            }
            else {
                diffInMinutes = now.diff(expectedTime, "minute");
                if (checkSettings.gracePeriod) {
                    isGrace = true;
                    console.log("GRACE PERIOD");
                    if (checkSettings.gracePeriod < diffInMinutes) {
                        console.log("LATE");
                        isLate = true;
                    }
                }
                else {
                    isLate = true;
                    console.log("LATE WITHOUT GRACE PERIOD");
                }
            }
            yield prisma_1.prisma.check.create({
                data: {
                    type: "CheckIn",
                    isCheckInLate: isLate,
                    checkInDifference: diffInMinutes,
                    isCheckOutEarly: false,
                    isGrace,
                    checkInMessage: message,
                    checkInTime: checkInDate,
                    memberId,
                    organizationId,
                },
            });
        }
        else if (lastCheck.type === "CheckIn") {
            hour = (checkSettings === null || checkSettings === void 0 ? void 0 : checkSettings.checkOutTime)
                .checkOutHour;
            minute = (checkSettings === null || checkSettings === void 0 ? void 0 : checkSettings.checkOutTime)
                .checkOutMinute;
            expectedTime = (0, dayjs_1.default)().hour(hour).minute(minute).second(0);
            type = "checkOut";
            isEarly = false;
            if (now.isAfter(expectedTime) || now.isSame(expectedTime)) {
                isEarly = false;
                console.log("ON TIME");
            }
            else {
                diffInMinutes = now.diff(expectedTime, "minute");
                isEarly = true;
            }
            yield prisma_1.prisma.check.update({
                where: {
                    id: lastCheck.id,
                },
                data: {
                    type: "CheckOut",
                    isCheckOutEarly: isEarly,
                    checkOutDifference: diffInMinutes,
                    checkOutMessage: message,
                    checkOutTime: now.toDate(),
                },
            });
        }
        let text = "";
        if (type === "checkIn") {
            text = isLate
                ? `Check in ${Math.abs(diffInMinutes)} minutes late.`
                : "Check in on time.";
        }
        else if (type === "checkOut") {
            text = isEarly
                ? `Check out ${Math.abs(diffInMinutes)} minutes early.`
                : "Check out on time.";
        }
        res.status(201).json({
            success: true,
            message: text,
            type,
            checkInTime: now.toDate(),
        });
    }
    catch (error) {
        next(error);
    }
});
exports.checkInOut = checkInOut;
const getCheck = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId } = req.params;
        const organization = yield prisma_1.prisma.memberOrganization.findFirst({
            where: {
                memberId,
                organizationId,
            },
        });
        if (!organization) {
            return next(new error_1.CustomErrors({
                statusCode: 400,
                message: "Member or Organization not found",
            }));
        }
        const checks = yield prisma_1.prisma.check.findFirst({
            where: {
                memberId,
                organizationId,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
        res.status(200).json(checks);
    }
    catch (error) {
        next(error);
    }
});
exports.getCheck = getCheck;
const getChecksAndAttendance = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId } = req.params;
        const { duration } = req.query;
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
        const checks = yield prisma_1.prisma.check.findMany({
            where: {
                organizationId,
                memberId,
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
        const leaves = yield prisma_1.prisma.leave.findMany({
            where: {
                organizationId,
                memberId,
                createdAt: {
                    gte: durationAgo,
                    lte: now,
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });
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
        console.log(error);
        next(error);
    }
});
exports.getChecksAndAttendance = getChecksAndAttendance;
const getAttendance = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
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
        const checkIn = yield prisma_1.prisma.check.findMany({
            where: {
                organizationId,
                memberId,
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
            select: { id: true },
        });
        const leaves = yield prisma_1.prisma.leave.findMany({
            where: {
                organizationId,
                memberId,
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
            select: { id: true },
        });
        const totalNumber = checkIn.length + leaves.length;
        const obtainNumber = checkIn.length;
        res.status(200).json({ totalNumber, obtainNumber });
    }
    catch (error) {
        next(error);
    }
});
exports.getAttendance = getAttendance;
const getChecks = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId } = req.params;
        const now = new Date();
        const startOfCurrentYear = (0, date_fns_1.startOfYear)(now);
        const endOfCurrentMonth = (0, date_fns_1.endOfMonth)(now);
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
        // Fetch only checks from start of year to now
        const checks = yield prisma_1.prisma.check.findMany({
            where: {
                memberId,
                organizationId,
                createdAt: {
                    gte: startOfCurrentYear,
                    lte: endOfCurrentMonth,
                },
            },
            select: {
                createdAt: true,
                isCheckInLate: true,
            },
        });
        // Build monthly summary
        const map = new Map();
        const diffInMonths = (0, date_fns_1.differenceInMonths)(endOfCurrentMonth, startOfCurrentYear);
        for (let i = 0; i <= diffInMonths; i++) {
            const monthDate = (0, date_fns_1.subMonths)(endOfCurrentMonth, diffInMonths - i);
            const month = monthNames[monthDate.getMonth()];
            const filteredChecks = checks.filter((item) => {
                const checkDate = new Date(item.createdAt);
                return (checkDate.getMonth() === monthDate.getMonth() &&
                    checkDate.getFullYear() === monthDate.getFullYear());
            });
            map.set(month, {
                month,
                OnTime: filteredChecks.filter((item) => !item.isCheckInLate).length,
                Late: filteredChecks.filter((item) => item.isCheckInLate).length,
            });
        }
        res.status(200).json(Array.from(map.values()));
    }
    catch (error) {
        next(error);
    }
});
exports.getChecks = getChecks;
