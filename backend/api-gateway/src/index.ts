import express from "express";
import cors from "cors";
import morgan from "morgan";
import proxy from "express-http-proxy";
import "dotenv/config";

const PORT = 8080;
const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan("dev"));
app.use("/auth", proxy("http://auth-service:6001"));
app.use("/admin", proxy("http://admin-service:6002"));
app.use("/member", proxy("http://member-service:6003"));

app.get("/health", (req, res) => {
  res.send("Api gateway is working");
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
