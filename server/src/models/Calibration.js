// Calibration model: har calibration ka record (history)
const mongoose = require("mongoose");

const calibrationSchema = new mongoose.Schema(
  {
    equipment: { type: mongoose.Schema.Types.ObjectId, ref: "Equipment", required: true },
    calibratedOn: { type: Date, required: true },
    nextDue: { type: Date, required: true },
    performedBy: { type: String, required: true }, // technician / agency ka naam
    certificateNo: { type: String },
    result: { type: String, enum: ["Pass", "Fail"], required: true },
    remarks: { type: String },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Calibration", calibrationSchema);
