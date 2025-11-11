import express from "express";
import { createServer } from "http";
import { socketIo } from "./socket";
import cors from "cors";
import cookieParser from "cookie-parser";
// Routes
import authRouter from "../routes/auth.router";
import organizationRouter from "../routes/organization.router";
import checkRouter from "../routes/check.router";
import projectRouter from "../routes/project.router";
import taskRouter from "../routes/task.router";
import chatsRouter from "../routes/chats.router";
import { errorMiddleware } from "../middleware/error.middleware";

import mongoose from "mongoose";
import { consumer, initKakfaTopics, producer } from "./kafka";
import { kafkaSubscriptions } from "./kafka.subscriptions";

export const ExpressServer = async () => {
  const app = express();
  const server = createServer(app);
  const io = socketIo(server);

  // Middlewares
  app.use(
    cors({
      origin: ["http://localhost:3000"],
      credentials: true,
    })
  );

  app.use(
    cors({
      origin: ["http://localhost:3000"],
    })
  );
  // Routes
  app.use(express.json());
  app.use(cookieParser());
  app.use("/auth", authRouter);
  app.use("/organizations", organizationRouter);
  app.use("/check", checkRouter);
  app.use("/project", projectRouter);
  app.use("/task", taskRouter);
  app.use("/chats", chatsRouter);

  // Error Middleware
  app.use(errorMiddleware);

  app.get("/health", (req, res) => {
    res.send("Hello World");
  });

  mongoose
    .connect(process.env.DATABASE_URL!)
    .then(() => {
      console.log("Database connected");
    })
    .catch((error) => {
      console.log(error);
    });
  await initKakfaTopics();
  await Promise.all([await producer.connect(), await consumer.connect()]);
  await kafkaSubscriptions(io);
  console.log("Kafka connected");
  return server;
};
