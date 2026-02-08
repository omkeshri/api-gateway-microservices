import { NextFunction, Response } from "express";
import { CustomRequest } from "../utils/types";
import { minusToken, refillToken } from "../utils/rate-limit";

type RateScope = "ip" | "user";
type RateWindow = "day" | "month";

const REFILL_DURATION_MAP = {
    day: 1440,
    month: 30 * 1440
};

type RateLimitProps = {
    scope: RateScope,
    window: RateWindow,
    capacity?: number,
    refillRate?: number;
}

const getRequiredParams = (req: CustomRequest, type: string) => {
    try {
        if (type === "ip") {
            if (!req.ip) {
                throw new Error("IP not found on request");
            }
            return req.ip;
        }

        else if (type === "user") {
            if (!req.user?.id) {
                throw new Error("User not found on request");
            }
            return req.user.id;
        }

        throw new Error(`Invalid type: ${type}`);
    } catch (error) {
        throw error;
    }
};

export const rateLimit = ({ scope = 'user', window = 'day', capacity = 10, refillRate = 1, }: RateLimitProps) => {
    return async (req: CustomRequest, res: Response, next: NextFunction) => {
        try {
            const typeKey = getRequiredParams(req, scope);
            if (!typeKey) {
                throw new Error("User IP missing");
            }

            const tokenCapacity = capacity;
            const tokenRefillRate = refillRate;
            const tokenRefillMinutes = REFILL_DURATION_MAP[window as keyof typeof REFILL_DURATION_MAP];
            const redis = req.app.locals.redis;
            const sessionKey = `rate_limit_${typeKey}_${window}`;

            const redisData = await redis.get(sessionKey);

            let finalSession;

            if (!redisData) {
                finalSession = {
                    tokens: tokenCapacity - 1,
                    lastRefillTime: Date.now(),
                };
            }
            else {
                const limitData = JSON.parse(redisData);
                const updatedSession = refillToken(tokenCapacity, tokenRefillRate, limitData, tokenRefillMinutes);

                if (updatedSession.tokens <= 0) {
                    return res.status(429).json({ error: "Rate limit exceeded" });
                }

                finalSession = minusToken(updatedSession);
            }

            await redis.set(
                sessionKey,
                JSON.stringify(finalSession),
                { EX: 60 * 60 }
            );

            req.rateLimit = { ...req.rateLimit, [`${scope}_${window}`]: finalSession };
            next();
        } catch (err: any) {
            res.status(500).json({
                message: err?.message || "Internal Server Error"
            });
        }
    }
}