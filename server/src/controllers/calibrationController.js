// Calibration add karna (is se device ki next due date auto update hoti hai)
const Calibration = require("../models/Calibration");
const Equipment = require("../models/Equipment");
const calcStatus = require("../utils/calcStatus");

// POST /api/calibrations
// body: { equipment, calibratedOn, performedBy, certificateNo, result, remarks }
const addCalibration = async (req, res, next) => {
  try {
    const { equipment: equipmentId, calibratedOn, performedBy, certificateNo, result, remarks } = req.body;

    const equipment = await Equipment.findById(equipmentId);
    if (!equipment) {
      res.status(404);
      throw new Error("Equipment not found");
    }

    // Next due date = calibration date + frequency (din)
    const nextDue = new Date(calibratedOn);
    nextDue.setDate(nextDue.getDate() + equipment.calibrationFrequencyDays);

    const calibration = await Calibration.create({
      equipment: equipment._id,
      calibratedOn,
      nextDue,
      performedBy,
      certificateNo,
      result,
      remarks,
      createdBy: req.user._id,
    });

    // Device ko update karo
    equipment.lastCalibratedOn = calibratedOn;
    equipment.nextDueDate = nextDue;
    // Fail hua to Out of Service, warna date ke hisab se status
    equipment.status = result === "Fail" ? "Out of Service" : calcStatus(nextDue, "Active");
    await equipment.save();

    res.status(201).json(calibration);
  } catch (error) {
    next(error);
  }
};

// GET /api/calibrations  (sab devices ki calibrations, latest pehle)
const getAllCalibrations = async (req, res, next) => {
  try {
    const list = await Calibration.find()
      .sort({ calibratedOn: -1 })
      .populate("equipment", "assetId name department");
    res.json(list);
  } catch (error) {
    next(error);
  }
};

module.exports = { addCalibration, getAllCalibrations };
