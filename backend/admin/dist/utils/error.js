"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomErrors = void 0;
class CustomErrors extends Error {
    constructor({ message, statusCode, }) {
        super();
        this.message = message;
        this.statusCode = statusCode;
    }
}
exports.CustomErrors = CustomErrors;
