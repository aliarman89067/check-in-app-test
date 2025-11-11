import express from "express";
import cors from "cors";
import morgan from "morgan";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import "dotenv/config";
// Router
import authRouter from "./routes/auth.router";
import { errorMiddleware } from "./middlewares/error.middleware";

const PORT = 6001;

const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(cookieParser());
app.use("/", authRouter);

app.get("/test", (req, res) => {
  res.send("It's working");
});
app.use(errorMiddleware);

mongoose
  .connect(process.env.DATABASE_URL!)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Auth Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log(`Mongodb error ${error}`);
  });
