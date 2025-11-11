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
const express_app_1 = require("./utils/express-app");
const PORT = 6002;
const startServer = () => __awaiter(void 0, void 0, void 0, function* () {
    const expressApp = yield (0, express_app_1.ExpressApp)();
    expressApp.listen(PORT, () => {
        console.log(`Admin server in running on port ${PORT}`);
    });
});
startServer();
