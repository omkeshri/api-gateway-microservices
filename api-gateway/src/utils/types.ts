import { Request } from "express";

export interface CustomRequest extends Request {
    user?: {
        id: string;
        emailId: string;
    };
    rateLimit?: any;
    userSession?: string;
}
