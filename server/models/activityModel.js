// backend/models/activityModel.js
import mongoose from "mongoose";

const activitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  loginMethod: { type: String, enum: ["email", "google", "otp", "other"], required: true },
  ipAddress: { type: String, default: "" },
  userAgent: { type: String, default: "" },
  status: { type: String, enum: ["success", "failed"], default: "success" },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, default: Date.now },
});

const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);
export default Activity;
