// Equipment model: hospital ka har device
const mongoose = require("mongoose");

const equipmentSchema = new mongoose.Schema(
  {
    assetId: { type: String, required: true, unique: true, trim: true }, // e.g. BME-001
    name: { type: String, required: true, trim: true }, // e.g. Ventilator
    model: { type: String, trim: true },
    serialNo: { type: String, trim: true },
    manufacturer: { type: String, trim: true },
    department: { type: String, required: true, trim: true }, // e.g. ICU
    location: { type: String, trim: true },

    // Har kitne din baad calibration chahiye (90 / 180 / 365)
    calibrationFrequencyDays: { type: Number, default: 365 },
    lastCalibratedOn: { type: Date },
    nextDueDate: { type: Date },

    status: {
      type: String,
      enum: ["Active", "Due Soon", "Overdue", "Out of Service"],
      default: "Active",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Equipment", equipmentSchema);
