// Equipment ke CRUD (Create, Read, Update, Delete)
const Equipment = require("../models/Equipment");
const Calibration = require("../models/Calibration");
const calcStatus = require("../utils/calcStatus");

// GET /api/equipment?search=&department=&status=
const getAllEquipment = async (req, res, next) => {
  try {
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
const updateEquipment = async (req, res, next) => {
  try {
    const equipment = await Equipment.findById(req.params.id);
    if (!equipment) {
      res.status(404);
      throw new Error("Equipment not found");
    }
    Object.assign(equipment, req.body);
    equipment.status = calcStatus(equipment.nextDueDate, equipment.status);
    await equipment.save();
    res.json(equipment);
  } catch (error) {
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
