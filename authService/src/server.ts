import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "redis";
import { connectMongo } from "./utils/mongo";
import authRouter from "./routes/auth.routes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json());
app.use((req, _res, next) => {
  console.log(
    `[${new Date().toISOString()}]`,
    req.method,
    req.originalUrl
  );
  next();
});
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
``
app.use("/", authRouter);

const initializeServer = async () => {
  try {
    await connectMongo();

    const redisClient = createClient();

    redisClient.on("error", (err) => {
      console.error("Redis Client Error:", err);
    });

    redisClient.on("connect", () => {
      console.log("Connected to Redis");
    });

    await redisClient.connect();

    app.locals.redis = redisClient;

    app.listen(PORT, () => {
      console.log(`Server running on port`, PORT);
    });
  } catch (error) {
    console.error("Failed to initialize server:", error);
    process.exit(1);
  }
};

initializeServer();