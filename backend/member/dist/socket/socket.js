"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Socket = void 0;
class Socket {
    constructor() {
        this.socket = null;
    }
    addSocket(socket) {
        this.socket = socket;
    }
    removeSocket() {
        this.socket = null;
    }
}
exports.Socket = Socket;
