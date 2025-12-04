// backend/controllers/activityController.js
import Activity from "../models/activityModel.js";

export const getActivityLogs = async (req, res) => {
  try {
    const userId = req.body.userId;
    if (!userId) return res.json({ success: false, message: "User not identified" });

    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 25, 100);
    const skip = (page - 1) * limit;

    const total = await Activity.countDocuments({ userId });
    const logs = await Activity.find({ userId }).sort({ timestamp: -1 }).skip(skip).limit(limit).lean();

    return res.json({ success: true, logs, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};
