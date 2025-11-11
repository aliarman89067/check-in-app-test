import { Kafka } from "kafkajs";

const kafka = new Kafka({
  brokers: ["localhost:9095", "localhost:9096", "localhost:9097"],
});

const admin = kafka.admin();

const initializeKafka = async () => {
  try {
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
    console.log("Kafka topics created");
  } catch (error) {
    console.log(error);
  }
};

initializeKafka();
