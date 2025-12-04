// backend/models/userModel.js
import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
  jwtId: { type: String, default: "" }, // optional identifier for session
  ipAddress: { type: String, default: "" },
  userAgent: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  lastActive: { type: Date, default: Date.now },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String }, // optional for Google-only
    googleId: { type: String, default: "" },
    verifyOtp: { type: String, default: "" },
    verifyOtpExpireAt: { type: Number, default: 0 },
    isAccountVerified: { type: Boolean, default: false },
    resetOtp: { type: String, default: "" },
    resetOtpExpireAt: { type: Number, default: 0 },

    // two-factor auth fields
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorOtp: { type: String, default: "" },
    twoFactorOtpExpireAt: { type: Number, default: 0 },

    // session/device management
    sessions: { type: [sessionSchema], default: [] },

    // last active timestamp
    lastActive: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const userModel = mongoose.models.User || mongoose.model("User", userSchema);

export default userModel;
