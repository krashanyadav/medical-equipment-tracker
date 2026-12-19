// Equipment ke CRUD (Create, Read, Update, Delete)
const Equipment = require("../models/Equipment");
const Calibration = require("../models/Calibration");
const calcStatus = require("../utils/calcStatus");
const refreshStatuses = require("../utils/refreshStatuses");

// Edit me sirf ye fields badal sakte hain (status, _id, createdAt waghera nahi)
const EDITABLE_FIELDS = [
  "assetId",
  "name",
  "model",
  "serialNo",
  "manufacturer",
  "department",
  "location",
  "calibrationFrequencyDays",
];

// GET /api/equipment?search=&department=&status=
const getAllEquipment = async (req, res, next) => {
  try {
    await refreshStatuses();

    const { search, department, status } = req.query;
    const filter = {};

    if (department) filter.department = department;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { assetId: { $regex: search, $options: "i" } },
        { serialNo: { $regex: search, $options: "i" } },
      ];
    }

    const list = await Equipment.find(filter).sort({ nextDueDate: 1 });
    res.json(list);
  } catch (error) {
    next(error);
  }
};

// GET /api/equipment/:id  (device + uski calibration history)
const getEquipmentById = async (req, res, next) => {
  try {
    await refreshStatuses();

    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      res.status(404);
      throw new Error("Equipment not found");
    }
    const history = await Calibration.find({ equipment: equipment._id }).sort({ calibratedOn: -1 });
    res.json({ equipment, history });
  } catch (error) {
    next(error);
  }
};

// POST /api/equipment
const createEquipment = async (req, res, next) => {
  try {
    const equipment = await Equipment.create(req.body);
    res.status(201).json(equipment);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400);
      error.message = "Asset ID already exists";
    }
    next(error);
  }
};

// PUT /api/equipment/:id
// body me sirf EDITABLE_FIELDS manzoor hain.
// status: "Out of Service" -> device band. Koi aur value -> date ke hisab se wapas Active/Due Soon/Overdue.
// status na diya ho -> OOS ko chhodkar date ke hisab se recalc.
const updateEquipment = async (req, res, next) => {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      res.status(404);
      throw new Error("Equipment not found");
    }

    for (const key of EDITABLE_FIELDS) {
      if (req.body[key] !== undefined) equipment[key] = req.body[key];
    }

    if (req.body.status !== undefined) {
      equipment.status =
        req.body.status === "Out of Service" ? "Out of Service" : calcStatus(equipment.nextDueDate, "Active");
    } else {
      const keepOOS = equipment.status === "Out of Service";
      equipment.status = calcStatus(equipment.nextDueDate, keepOOS ? "Out of Service" : "Active");
    }

    await equipment.save();
    res.json(equipment);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400);
      error.message = "Asset ID already exists";
    }
    next(error);
  }
};

// DELETE /api/equipment/:id
const deleteEquipment = async (req, res, next) => {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      res.status(404);
      throw new Error("Equipment not found");
    }
    await Calibration.deleteMany({ equipment: equipment._id });
    await equipment.deleteOne();
    res.json({ message: "Equipment deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
};
