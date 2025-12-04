// backend/controllers/userController.js
import userModel from "../models/userModel.js";
import Activity from "../models/activityModel.js";
import transporter from "../config/nodemailer.js";
import bcrypt from "bcryptjs";

// get user data (updates lastActive)
export const getUserData = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await userModel.findById(userId).lean();
    if (!user) return res.json({ success: false, message: "User Not Found" });

    await userModel.findByIdAndUpdate(userId, { lastActive: Date.now() });

    res.json({
      success: true,
      userData: {
        userId: user._id,
        name: user.name,
        email: user.email,
        isAccountVerified: user.isAccountVerified,
        twoFactorEnabled: !!user.twoFactorEnabled,
        lastActive: user.lastActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// get sessions
export const getSessions = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await userModel.findById(userId).lean();
    if (!user) return res.json({ success: false, message: "User not found" });

    return res.json({ success: true, sessions: user.sessions || [] });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// revoke session by index or jwtId, or all
export const revokeSession = async (req, res) => {
  try {
    const { userId } = req.body;
    const { jwtId, sessionIndex, all } = req.body;
    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });

    // logout from all devices
    if (all) {
      user.sessions = [];
      await user.save();

      res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      });

      return res.json({
        success: true,
        message: "All sessions revoked",
        revokedCurrent: true,
      });
    }

    let removedSession;
    if (typeof sessionIndex !== "undefined") {
      removedSession = user.sessions.splice(sessionIndex, 1)[0];
    } else if (jwtId) {
      const before = user.sessions.length;
      user.sessions = user.sessions.filter((s) => s.jwtId !== jwtId);
      removedSession =
        before !== user.sessions.length ? { jwtId } : null;
    } else {
      return res.json({
        success: false,
        message: "Provide jwtId or sessionIndex",
      });
    }

    await user.save();

    // if removing current session (token), clear cookie
    const currentToken = req.cookies?.token;
    const revokedCurrent =
      removedSession &&
      ((removedSession.jwtId &&
        currentToken &&
        removedSession.jwtId === currentToken) ||
        false);

    if (revokedCurrent) {
      // clear cookie to log the current client out
      res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
      });
    }

    return res.json({
      success: true,
      message: "Session revoked",
      revokedCurrent: !!revokedCurrent,
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// activity logs (paginated)
export const getActivityLogs = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId)
      return res.json({ success: false, message: "User not identified" });

    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 25, 100);
    const skip = (page - 1) * limit;

    const total = await Activity.countDocuments({ userId });
    const logs = await Activity.find({ userId })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      logs,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// toggle two-factor (enable/disable)
export const toggleTwoFactor = async (req, res) => {
  try {
    const { userId } = req.body;
    const { enable } = req.body;
    if (typeof enable === "undefined")
      return res.json({ success: false, message: "Provide enable boolean" });

    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });

    user.twoFactorEnabled = !!enable;
    await user.save();

    // security email
    try {
      await transporter.sendMail({
        from: process.env.SENDER_EMAIL,
        to: user.email,
        subject: `Two-factor authentication ${
          enable ? "enabled" : "disabled"
        }`,
        text: `Hello ${user.name},\n\nTwo-factor authentication was ${
          enable ? "enabled" : "disabled"
        } for your account. If this wasn't you, please change your password immediately.\n`,
      });
    } catch (e) {
      console.warn("2FA toggle email failed:", e.message);
    }

    return res.json({
      success: true,
      message: enable ? "Two-factor enabled" : "Two-factor disabled",
      twoFactorEnabled: user.twoFactorEnabled,
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// delete account
export const deleteAccount = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });

    // delete activities
    await Activity.deleteMany({ userId: user._id });

    // delete user
    await userModel.findByIdAndDelete(userId);

    // clear cookie
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });

    return res.json({ success: true, message: "Account deleted" });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// change password for logged-in user
export const changePassword = async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.json({
        success: false,
        message: "Current and new password are required",
      });
    }

    const user = await userModel.findById(userId);
    if (!user) return res.json({ success: false, message: "User not found" });

    if (!user.password) {
      return res.json({
        success: false,
        message:
          "This account is linked with Google login. Use reset password to set a password.",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Current password is wrong" });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    await user.save();

    try {
      await transporter.sendMail({
        from: process.env.SENDER_EMAIL,
        to: user.email,
        subject: "Your password was changed",
        text: `Hello ${user.name},\n\nYour password was just changed. If this wasn't you, reset your password immediately.\n`,
      });
    } catch (e) {
      console.warn("Password change email failed:", e.message);
    }

    return res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};
