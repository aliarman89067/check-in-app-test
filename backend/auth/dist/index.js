"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const mongoose_1 = __importDefault(require("mongoose"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
require("dotenv/config");
// Router
const auth_router_1 = __importDefault(require("./routes/auth.router"));
const error_middleware_1 = require("./middlewares/error.middleware");
const PORT = 6001;
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: ["http://localhost:3000"],
    credentials: true,
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, morgan_1.default)("dev"));
app.use((0, cookie_parser_1.default)());
app.use("/", auth_router_1.default);
app.get("/test", (req, res) => {
    res.send("It's working");
});
app.use(error_middleware_1.errorMiddleware);
mongoose_1.default
    .connect(process.env.DATABASE_URL)
    .then(() => {
    app.listen(PORT, () => {
        console.log(`Auth Server is running on port ${PORT}`);
    });
})
    .catch((error) => {
    console.log(`Mongodb error ${error}`);
});
