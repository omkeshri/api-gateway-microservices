import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "redis";
import { connectMongo } from "./utils/mongo";
import express, { Request, Response } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { verifySession } from "./middlewares/auth.middleware";
import { rateLimit } from "./middlewares/rate-limit.middleware";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

app.set("trust proxy", true);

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

const authService = createProxyMiddleware<Request, Response>({
  target: 'http://localhost:8001',
  changeOrigin: true,
  pathRewrite: {
    "^/api/auth": ""
  },
});

const userService = createProxyMiddleware<Request, Response>({
  target: 'http://localhost:8002',
  changeOrigin: true,
  pathRewrite: {
    "^/api/users": ""
  },
  on: {
    proxyReq: (proxyReq, req) => {
      const userSession = (req as any).userSession;
      if (userSession) {
        proxyReq.setHeader("x-user-session", userSession);
      }
    }
  }
});

const ipRateLimit = [
  rateLimit({ scope: "ip", window: "day" }),
  rateLimit({ scope: "ip", window: "month" })
];

const userRateLimit = [
  rateLimit({ scope: "user", window: "day" }),
  rateLimit({ scope: "user", window: "month" })
];

app.use("/api/auth", ...ipRateLimit, authService)
app.use("/api/users", ...ipRateLimit, verifySession, ...userRateLimit, userService)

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