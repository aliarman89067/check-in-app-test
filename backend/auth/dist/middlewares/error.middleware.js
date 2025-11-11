"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = void 0;
const _1 = require(".");
const errors_1 = require("../utils/errors");
const errorMiddleware = (err, req, res, next) => {
    if (res.headersSent) {
        next(err);
        return;
    }
    if (err instanceof errors_1.CustomErrors) {
        return res.status(err.statusCode).json({ message: err.message });
    }
    return res.status(500).json({ message: (0, _1.getErrorMessage)(err) });
};
exports.errorMiddleware = errorMiddleware;
