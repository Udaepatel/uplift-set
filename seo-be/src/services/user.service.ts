import { Router } from "express";
import { getUser } from "../controllers/user.controller";

const UserRouter: Router = Router();

UserRouter.get("/getUser", getUser);

export default UserRouter;
