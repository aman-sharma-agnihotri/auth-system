// backend/controllers/authController.js
import bycrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";
import transporter from "../config/nodemailer.js";
import { EMAIL_VERIFY_TEMPLATE, PASSWORD_RESET_TEMPLATE } from "../config/emailTemplates.js";
import { OAuth2Client } from "google-auth-library";
import Activity from "../models/activityModel.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const getClientIp = (req) => {
  // prefer x-forwarded-for (if behind proxy), else socket remote address
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : (req.ip || "");
};

const createJwtAndCookie = (res, user) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
};

const logActivity = async ({ userId, loginMethod = "other", req, status = "success", metadata = {} }) => {
  try {
    await Activity.create({
      userId,
      loginMethod,
      ipAddress: getClientIp(req),
      userAgent: req?.headers?.["user-agent"] || "",
      status,
      metadata,
    });
  } catch (e) {
    console.error("Activity log error:", e.message);
  }
};

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.json({ success: false, message: "Missing details" });

  try {
    const existingUser = await userModel.findOne({ email });
    if (existingUser) return res.json({ success: false, message: "User already exists" });

    const hashedPassword = await bycrypt.hash(password, 10);
    const user = new userModel({ name, email, password: hashedPassword });
    await user.save();

    const token = createJwtAndCookie(res, user);

    // store session with jwtId
    user.sessions.push({
      jwtId: token,
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"],
    });
    user.lastActive = Date.now();
    await user.save();

    // welcome email
    await transporter.sendMail({
      from: process.env.SENDER_EMAIL,
      to: email,
      subject: "Welcome to Auth System",
      text: `Welcome to Auth System website. Your account has been created with email id: ${email}`,
    });

    await logActivity({ userId: user._id, loginMethod: "email", req, status: "success" });

    return res.json({ success: true });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.json({ success: false, message: "Email and Password are required" });

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.json({ success: false, message: "Invalid Email" });

    if (!user.password) {
      return res.json({ success: false, message: "Account created via Google. Please login with Google or reset password." });
    }

    const isMatch = await bycrypt.compare(password, user.password);
    if (!isMatch) {
      await logActivity({ userId: user._id, loginMethod: "email", req, status: "failed", metadata: { reason: "invalid_password" } });
      return res.json({ success: false, message: "Invalid Password" });
    }

    // two-factor
    if (user.twoFactorEnabled) {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      user.twoFactorOtp = otp;
      user.twoFactorOtpExpireAt = Date.now() + 15 * 60 * 1000;
      await user.save();

      await transporter.sendMail({
        from: process.env.SENDER_EMAIL,
        to: user.email,
        subject: "Your 2FA OTP",
        text: `Your 2FA OTP is ${otp}. It expires in 15 minutes.`,
      });

      await logActivity({ userId: user._id, loginMethod: "email", req, status: "success", metadata: { twoFactor: true } });

      return res.json({ success: true, twoFactorRequired: true, message: "Two-factor OTP sent to email" });
    }

    // normal login -> issue token
    const token = createJwtAndCookie(res, user);

    user.sessions.push({
      jwtId: token,
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"],
      lastActive: Date.now(),
    });
    user.lastActive = Date.now();
    await user.save();

    await logActivity({ userId: user._id, loginMethod: "email", req, status: "success" });

    return res.json({ success: true });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const verifyTwoFactor = async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.json({ success: false, message: "Email and OTP required" });

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.json({ success: false, message: "User not found" });

    if (!user.twoFactorOtp || user.twoFactorOtp !== otp) return res.json({ success: false, message: "Invalid OTP" });
    if (user.twoFactorOtpExpireAt < Date.now()) return res.json({ success: false, message: "OTP expired" });

    user.twoFactorOtp = "";
    user.twoFactorOtpExpireAt = 0;
    user.lastActive = Date.now();
    await user.save();

    const token = createJwtAndCookie(res, user);

    user.sessions.push({
      jwtId: token,
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"],
      lastActive: Date.now(),
    });
    await user.save();

    await logActivity({ userId: user._id, loginMethod: "otp", req, status: "success" });

    return res.json({ success: true, message: "2FA verified, logged in" });
  } catch (error) {
    console.error("2FA verify error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const send2faOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.json({ success: false, message: "Email required" });

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.json({ success: false, message: "User not found" });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.twoFactorOtp = otp;
    user.twoFactorOtpExpireAt = Date.now() + 15 * 60 * 1000;
    await user.save();

    await transporter.sendMail({
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: "Your 2FA OTP",
      text: `Your 2FA OTP is ${otp}. It expires in 15 minutes.`,
    });

    await logActivity({ userId: user._id, loginMethod: "otp", req, status: "success", metadata: { sent: true } });

    return res.json({ success: true, message: "2FA OTP sent" });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const logout = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });
    return res.json({ success: true, message: "Logged Out" });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

export const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.json({ success: false, message: "Missing idToken" });

    const ticket = await googleClient.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name } = payload;

    let user = await userModel.findOne({ $or: [{ googleId }, { email }] });
    const isNewUser = !user;

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      user = new userModel({
        name: name || "Google User",
        email,
        googleId,
        password: "",
        isAccountVerified: true,
      });
      await user.save();
    }

    const token = createJwtAndCookie(res, user);

    user.sessions.push({
      jwtId: token,
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"],
      lastActive: Date.now(),
    });
    user.lastActive = Date.now();
    await user.save();

    if (isNewUser) {
      try {
        await transporter.sendMail({
          from: process.env.SENDER_EMAIL,
          to: user.email,
          subject: "Welcome to Auth System",
          text: `Welcome ${user.name}, your account was created using your Google account.`,
        });
      } catch (e) {
        console.warn("Welcome email failed:", e.message);
      }
    }

    await logActivity({ userId: user._id, loginMethod: "google", req, status: "success" });

    return res.json({ success: true, message: "Logged in with Google" });
  } catch (error) {
    console.error("Google auth error:", error);
    return res.json({ success: false, message: error.message });
  }
};

// Send Verification OTP
export const sendVerifyOtp = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await userModel.findById(userId);
    if (user.isAccountVerified) return res.json({ success: false, message: "Account already verified" });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.verifyOtp = otp;
    user.verifyOtpExpireAt = Date.now() + 24 * 60 * 60 * 1000;
    await user.save();

    await transporter.sendMail({
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: "Account Verification OTP",
      html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email),
    });

    await logActivity({ userId: user._id, loginMethod: "email", req, status: "success", metadata: { verifyOtpSent: true } });

    res.json({ success: true, message: "Verification OTP sent to your email" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// verify email
export const verifyEmail = async (req, res) => {
  const { userId, otp } = req.body;
  if (!userId || !otp) return res.json({ success: false, message: "Missing details" });

  try {
    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });
    if (user.verifyOtp === "" || user.verifyOtp !== otp) return res.json({ success: false, message: "Invalid OTP" });
    if (user.verifyOtpExpireAt < Date.now()) return res.json({ success: false, message: "OTP Expired" });

    user.isAccountVerified = true;
    user.verifyOtp = "";
    user.verifyOtpExpireAt = 0;
    await user.save();

    await logActivity({ userId: user._id, loginMethod: "email", req, status: "success", metadata: { verifiedEmail: true } });

    return res.json({ success: true, message: "Email verified successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// send reset otp
export const sendResetOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.json({ success: false, message: "Email is required" });

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.json({ success: false, message: "User not found" });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    user.resetOtp = otp;
    user.resetOtpExpireAt = Date.now() + 15 * 60 * 1000;
    await user.save();

    await transporter.sendMail({
      from: process.env.SENDER_EMAIL,
      to: user.email,
      subject: "Password Reset OTP",
      html: PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email),
    });

    await logActivity({ userId: user._id, loginMethod: "email", req, status: "success", metadata: { resetOtpSent: true } });

    return res.json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// reset password
export const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword)
    return res.json({
      success: false,
      message: "Email, OTP, and New Password are required",
    });

  try {
    const user = await userModel.findOne({ email });
    if (!user)
      return res.json({ success: false, message: "User Not Found" });
    if (user.resetOtp === "" || user.resetOtp !== otp)
      return res.json({ success: false, message: "Invalid OTP" });
    if (user.resetOtpExpireAt < Date.now())
      return res.json({ success: false, message: "OTP Expired" });

    const hashedPassword = await bycrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetOtp = "";
    user.resetOtpExpireAt = 0;
    await user.save();

    await logActivity({
      userId: user._id,
      loginMethod: "email",
      req,
      status: "success",
      metadata: { passwordReset: true },
    });

    return res.json({
      success: true,
      message: "Password has been reset successfully",
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// simple auth check endpoint
export const isAuthenticated = async (req, res) => {
  try {
    // userAuth middleware already validates token and sets req.body.userId
    return res.json({ success: true });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};
