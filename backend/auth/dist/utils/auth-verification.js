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
exports.checkOTP = exports.checkSignInPermissions = exports.checkSignupPermissions = void 0;
const redis_1 = require("./redis");
const errors_1 = require("./errors");
const checkSignupPermissions = (email, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const count = Number(yield redis_1.redis.get(`signup:${email}`)) || 0;
        if (count >= 5) {
            return next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "Too many signup request. Please wait for 30 minutes.",
            }));
        }
        yield redis_1.redis.set(`signup:${email}`, count + 1, "EX", 60 * 30);
    }
    catch (error) {
        console.log(error);
    }
});
exports.checkSignupPermissions = checkSignupPermissions;
const checkSignInPermissions = (email, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const count = Number(yield redis_1.redis.get(`signin:${email}`)) || 0;
        if (count >= 10) {
            return next(new errors_1.CustomErrors({
                statusCode: 401,
                message: "Too many signin request. Please wait for 30 minutes.",
            }));
        }
        yield redis_1.redis.set(`signin:${email}`, count + 1, "EX", 60 * 30);
    }
    catch (error) {
        console.log(error);
    }
});
exports.checkSignInPermissions = checkSignInPermissions;
const checkOTP = (email, next) => __awaiter(void 0, void 0, void 0, function* () {
    const notCoolDown = yield redis_1.redis.get(`cooldown:${email}`);
    const count = Number(yield redis_1.redis.get(`otp:${email}`)) || 0;
    if (notCoolDown) {
        return next(new errors_1.CustomErrors({
            statusCode: 401,
            message: "Please wait for 1 minute before sending OTP again.",
        }));
    }
    if (count >= 5) {
        return next(new errors_1.CustomErrors({
            statusCode: 401,
            message: "Too many OTP sended. Please wait for 10 minutes before sending OTP again.",
        }));
    }
    yield redis_1.redis.set(`cooldown:${email}`, "true", "EX", 60);
    yield redis_1.redis.set(`otp:${email}`, count + 1, "EX", 60 * 10);
});
exports.checkOTP = checkOTP;
