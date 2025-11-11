"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomErrors = void 0;
class CustomErrors extends Error {
    constructor({ statusCode, message, }) {
        super();
        this.statusCode = statusCode;
        this.message = message;
    }
}
exports.CustomErrors = CustomErrors;
