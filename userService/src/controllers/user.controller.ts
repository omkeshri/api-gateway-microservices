import { Response } from "express";
import User from "../models/user.model";
import { CustomRequest } from "../utils/types";

// always use .create/.save to create/update the user document respectively

export const getUsers = async (req: CustomRequest, res: Response) => {
    try {
        const users = await User.find();

        const userSessionKey = req.headers["x-user-session"];
        const redis = req.app.locals.redis;
        const user = await redis.get(userSessionKey);

        res.json({
            count: users.length,
            data: users,
            user: JSON.parse(user),
        });
    } catch (err: any) {
        res.status(500).json({
            message: err?.message || "Internal Server Error"
        });
    }
}


