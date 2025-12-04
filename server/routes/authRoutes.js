// backend/routes/authRoutes.js
import express from "express";
import {
  isAuthenticated,
  login,
  logout,
  register,
  resetPassword,
  sendResetOtp,
  sendVerifyOtp,
  verifyEmail,
  googleAuth,
  send2faOtp,
  verifyTwoFactor,
} from "../controllers/authController.js";
import userAuth from "../middleware/userAuth.js";

const authRouter = express.Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/logout", logout);
authRouter.post("/send-verify-otp", userAuth, sendVerifyOtp);
authRouter.post("/verify-account", userAuth, verifyEmail);
authRouter.get("/is-auth", userAuth, isAuthenticated);
authRouter.post("/send-reset-otp", sendResetOtp);
authRouter.post("/reset-password", resetPassword);

// Google and 2FA endpoints
authRouter.post("/google", googleAuth);
authRouter.post("/send-2fa-otp", send2faOtp);
authRouter.post("/verify-2fa", verifyTwoFactor);

export default authRouter;
