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
exports.syncSocket = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../utils/prisma");
const syncSocket = (_a) => __awaiter(void 0, [_a], void 0, function* ({ socketId, token, role, }) {
    try {
        if (role === "admin" && token) {
            const data = jsonwebtoken_1.default.verify(token, process.env.ACCESS_TOKEN_SECRET);
            if (data.id && data.email) {
                console.log("Updating admin socket id");
                yield prisma_1.prisma.admin.update({
                    where: {
                        id: data.id,
                    },
                    data: {
                        socketId,
                    },
                });
            }
        }
    }
    catch (error) {
        console.log(error);
    }
});
exports.syncSocket = syncSocket;
