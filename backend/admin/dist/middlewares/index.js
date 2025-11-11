"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getErrorMessage = void 0;
const getErrorMessage = (err) => {
    if (err instanceof Error) {
        return err.message;
    }
    else if (err && typeof err === "object" && "message" in err) {
        return String(err.message);
    }
    else if (typeof err === "string") {
        return err;
    }
    else {
        return "Something went wrong!";
    }
};
exports.getErrorMessage = getErrorMessage;
