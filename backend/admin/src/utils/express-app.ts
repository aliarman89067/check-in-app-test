import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import adminRouter from "../routes/admin.router";
import projectRouter from "../routes/project.router";
import checksRouter from "../routes/checks.router";
import membersRouter from "../routes/members.router";
import chatsRouter from "../routes/chats.router";
import { errorMiddleware } from "../middlewares/error.middleware";
import { createServer } from "http";
import { socketIo } from "./socket";
import { consumer, initKakfaTopics, producer } from "./kafka";
import { kafkaSubscriptions } from "./kafka.subscriptions";

export const ExpressApp = async () => {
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
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  // Routes
  app.use("/organizations", adminRouter);
  app.use("/projects", projectRouter);
  app.use("/checks", checksRouter);
  app.use("/members", membersRouter);
  app.use("/chats", chatsRouter);
  // app.set("trust proxy", ["loopback", "linklocal", "uniquelocal"]);

  // Error Middleware
  app.use(errorMiddleware);

  app.get("/health", (req, res) => {
    const ip =
      req.headers["cf-connecting-ip"] ||
      req.headers["x-real-ip"] ||
      req.headers["x-forwarded-for"] ||
      req.socket.remoteAddress ||
      "";
    res.send(`Hello World ${ip}`);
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
