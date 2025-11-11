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
const kafkajs_1 = require("kafkajs");
const kafka = new kafkajs_1.Kafka({
    brokers: ["localhost:9095", "localhost:9096", "localhost:9097"],
});
const admin = kafka.admin();
const initializeKafka = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield admin.connect();
        yield admin.createTopics({
            topics: [
                { topic: "organization-created" },
                { topic: "Admin-Message" },
                { topic: "Member-Message" },
                { topic: "admin-updated-message" },
                { topic: "member-updated-message" },
            ],
        });
        console.log("Kafka topics created");
    }
    catch (error) {
        console.log(error);
    }
});
initializeKafka();
