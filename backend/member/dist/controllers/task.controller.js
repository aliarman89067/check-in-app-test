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
exports.deleteTask = exports.updateTask = exports.createTask = exports.getTasks = void 0;
const prisma_1 = require("../utils/prisma");
const error_1 = require("../utils/error");
const getTasks = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { organizationId } = req.params;
        const tasks = yield prisma_1.prisma.task.findMany({
            where: {
                memberId,
                organizationId,
            },
            orderBy: {
                createdAt: "desc",
            },
        });
        res.status(200).json(tasks);
    }
    catch (error) {
        next(error);
    }
});
exports.getTasks = getTasks;
const createTask = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { text, organizationId } = req.body;
        const memberId = req.id;
        const task = yield prisma_1.prisma.task.create({
            data: {
                text,
                memberId,
                organizationId,
                isCompleted: false,
            },
        });
        res.status(201).json(task);
    }
    catch (error) {
        next(error);
    }
});
exports.createTask = createTask;
const updateTask = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { taskId } = req.body;
        const task = yield prisma_1.prisma.task.findUnique({
            where: {
                id: taskId,
            },
        });
        if (!task) {
            return next(new error_1.CustomErrors({
                statusCode: 404,
                message: "Task not found!",
            }));
        }
        const updatedTask = yield prisma_1.prisma.task.update({
            where: {
                id: taskId,
            },
            data: {
                isCompleted: !task.isCompleted,
            },
        });
        res.status(200).json(updatedTask);
    }
    catch (error) {
        next(error);
    }
});
exports.updateTask = updateTask;
const deleteTask = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const memberId = req.id;
        const { taskId } = req.params;
        yield prisma_1.prisma.task.delete({
            where: {
                id: taskId,
            },
        });
        res
            .status(200)
            .json({ success: true, message: "Task deleted successfully" });
    }
    catch (error) {
        next(error);
    }
});
exports.deleteTask = deleteTask;
