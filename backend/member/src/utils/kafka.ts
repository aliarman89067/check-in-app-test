import { Kafka, Partitioners } from "kafkajs";

const kafka = new Kafka({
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

export const initKakfaTopics = async () => {
  const admin = kafka.admin();

  await admin.connect();
  await admin.createTopics({
    topics: [
      { topic: "organization-created" },
      { topic: "Admin-Message" },
      { topic: "Member-Message" },
      { topic: "admin-updated-message" },
      { topic: "member-updated-message" },
    ],
  });
};

export const producer = kafka.producer({
  createPartitioner: Partitioners.LegacyPartitioner,
  allowAutoTopicCreation: true,
});
export const consumer = kafka.consumer({ groupId: "member-id" });
