import { Router } from "express";
import { getUsers } from "../controllers/user.controller";

const userRouter = Router();

// GET /api/user
userRouter.get("/", getUsers);

export default userRouter;
