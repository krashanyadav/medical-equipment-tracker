// Dashboard ke cards ke liye counts
const Equipment = require("../models/Equipment");
const refreshStatuses = require("../utils/refreshStatuses");

// GET /api/dashboard/stats
const getStats = async (req, res, next) => {
  try {
    await refreshStatuses();

    const [total, active, dueSoon, overdue, outOfService] = await Promise.all([
      Equipment.countDocuments(),
      Equipment.countDocuments({ status: "Active" }),
      Equipment.countDocuments({ status: "Due Soon" }),
      Equipment.countDocuments({ status: "Overdue" }),
      Equipment.countDocuments({ status: "Out of Service" }),
    ]);

    // Jin devices ki date nikalne wali hai ya nikal chuki hai (sabse pehle wale 5)
    const upcoming = await Equipment.find({ status: { $in: ["Due Soon", "Overdue"] } })
      .sort({ nextDueDate: 1 })
      .limit(5)
      .select("assetId name department nextDueDate status");

    res.json({ total, active, dueSoon, overdue, outOfService, upcoming });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStats };
