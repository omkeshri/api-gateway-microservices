import { Request, Response } from "express";
import User from "../models/user.model";

export const login = async (req: Request, res: Response) => {
    try {
        const { emailId, password } = req.body;

        const user = await User.findOne({
            emailId,
        })

        if (!user) {
            throw new Error('Invalid Credentials');
        }

        const isPasswordValid = user.validatePassword(password);

        if (!isPasswordValid) {
            throw new Error('Invalid Credentials');
        }

        const sessionToken = user.generateJwt();

        const redis = req.app.locals.redis;
        const userRedisKey = `user_session_${user._id}`

        await redis.set(userRedisKey, JSON.stringify({ id: user._id, emailId }), {
            EX: 60 * 60 * 24,
        });

        res.json({
            token: sessionToken,
        });
    } catch (err: any) {
        res.status(500).json({
            message: err?.message || "Internal Server Error"
        });
    }
}

export const signup = async (req: Request, res: Response) => {
    try {
        const { emailId, password, name } = req.body;

        if (!emailId || !password || !name) {
            throw new Error('Email Id, Password and Name are required fields');
        }

        // search for existing user
        const existingUser = await User.findOne({
            emailId
        })

        if (existingUser) {
            throw new Error('User already exist');
        }

        // create user
        const user = await User.create({
            emailId,
            password,
            name
        });

        res.json({
            message: 'User Created Successfully',
            id: user?._id
        });
    } catch (error: any) {
        res.status(500).json({
            message: error?.message || "Internal Server Error"
        });

    }
}