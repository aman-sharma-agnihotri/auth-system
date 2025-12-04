// backend/routes/userRoutes.js
import express from "express";
import userAuth from "../middleware/userAuth.js";
import {
  getUserData,
  getSessions,
  revokeSession,
  getActivityLogs,
  toggleTwoFactor,
  deleteAccount,
  changePassword,
} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.get("/data", userAuth, getUserData);

// activity logs
userRouter.post("/activity", userAuth, getActivityLogs);

// sessions
userRouter.get("/sessions", userAuth, getSessions);
userRouter.post("/sessions/revoke", userAuth, revokeSession);

// two-factor toggle
userRouter.post("/twofactor", userAuth, toggleTwoFactor);

// change password
userRouter.post("/change-password", userAuth, changePassword);

// delete account
userRouter.post("/delete", userAuth, deleteAccount);

export default userRouter;
