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
exports.ExpressServer = void 0;
const express_1 = __importDefault(require("express"));
const http_1 = require("http");
const socket_1 = require("./socket");
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
// Routes
const auth_router_1 = __importDefault(require("../routes/auth.router"));
const organization_router_1 = __importDefault(require("../routes/organization.router"));
const check_router_1 = __importDefault(require("../routes/check.router"));
const project_router_1 = __importDefault(require("../routes/project.router"));
const task_router_1 = __importDefault(require("../routes/task.router"));
const chats_router_1 = __importDefault(require("../routes/chats.router"));
const error_middleware_1 = require("../middleware/error.middleware");
const mongoose_1 = __importDefault(require("mongoose"));
const kafka_1 = require("./kafka");
const kafka_subscriptions_1 = require("./kafka.subscriptions");
const ExpressServer = () => __awaiter(void 0, void 0, void 0, function* () {
    const app = (0, express_1.default)();
    const server = (0, http_1.createServer)(app);
    const io = (0, socket_1.socketIo)(server);
    // Middlewares
    app.use((0, cors_1.default)({
        origin: ["http://localhost:3000"],
        credentials: true,
    }));
    app.use((0, cors_1.default)({
        origin: ["http://localhost:3000"],
    }));
    // Routes
    app.use(express_1.default.json());
    app.use((0, cookie_parser_1.default)());
    app.use("/auth", auth_router_1.default);
    app.use("/organizations", organization_router_1.default);
    app.use("/check", check_router_1.default);
    app.use("/project", project_router_1.default);
    app.use("/task", task_router_1.default);
    app.use("/chats", chats_router_1.default);
    // Error Middleware
    app.use(error_middleware_1.errorMiddleware);
    app.get("/health", (req, res) => {
        res.send("Hello World");
    });
    mongoose_1.default
        .connect(process.env.DATABASE_URL)
        .then(() => {
        console.log("Database connected");
    })
        .catch((error) => {
        console.log(error);
    });
    yield Promise.all([yield kafka_1.producer.connect(), yield kafka_1.consumer.connect()]);
    yield (0, kafka_subscriptions_1.kafkaSubscriptions)(io);
    console.log("Kafka connected");
    return server;
});
exports.ExpressServer = ExpressServer;
