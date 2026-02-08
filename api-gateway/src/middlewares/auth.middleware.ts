import { NextFunction, Response } from "express";
import jwt, { Secret } from "jsonwebtoken";
import { CustomRequest } from "../utils/types";

export const verifySession = async (req: CustomRequest, res: Response, next: NextFunction) => {
    try {
        const { authorization } = req.headers;

        const sessionToken = authorization?.replace('Bearer', '')?.trim();
        if (!sessionToken) {
            throw new Error('Verification Failed');
        }

        const JWT_SECRET: Secret = process.env.JWT_SECRET as Secret;
        const decodedToken = jwt.verify(sessionToken, JWT_SECRET)

        const redis = req.app.locals.redis;
        const userRedisKey = `user_session_${decodedToken?.sub}`;
        const redisSession = await redis.get(userRedisKey);

        if (!redisSession) {
            throw new Error('Verification Failed')
        }

        req.user = JSON.parse(redisSession);
        req.userSession = userRedisKey;
        next();
    } catch (err: any) {
        res.status(500).json({
            message: err?.message || "Internal Server Error"
        });
    }
}