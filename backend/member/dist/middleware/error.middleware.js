"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = void 0;
const error_1 = require("../utils/error");
const _1 = require(".");
const errorMiddleware = (error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }
    if (error instanceof error_1.CustomErrors) {
        return res.status(error.statusCode).json({ message: error.message });
    }
    return res.status(500).json({ message: (0, _1.getErrorMessage)(error) });
};
exports.errorMiddleware = errorMiddleware;
