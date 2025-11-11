"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.consumer = exports.producer = void 0;
const kafkajs_1 = require("kafkajs");
const kafka = new kafkajs_1.Kafka({
    clientId: "admin-client",
    brokers: [
        "host.docker.internal:9095",
        "host.docker.internal:9096",
        "host.docker.internal:9097",
    ],
    connectionTimeout: 10000,
    retry: {
        retries: 10,
    },
});
exports.producer = kafka.producer({
    createPartitioner: kafkajs_1.Partitioners.LegacyPartitioner,
});
exports.consumer = kafka.consumer({ groupId: "member-id" });
