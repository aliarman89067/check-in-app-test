"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const express_http_proxy_1 = __importDefault(require("express-http-proxy"));
require("dotenv/config");
const PORT = 8080;
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: ["http://localhost:3000"],
    credentials: true,
}));
app.use(express_1.default.json());
app.use((0, morgan_1.default)("dev"));
app.use("/auth", (0, express_http_proxy_1.default)("http://localhost:6001"));
app.use("/admin", (0, express_http_proxy_1.default)("http://localhost:6002"));
app.use("/member", (0, express_http_proxy_1.default)("http://localhost:6003"));
app.get("/health", (req, res) => {
    res.send("Api gateway is working");
});
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
