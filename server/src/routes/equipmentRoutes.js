const express = require("express");
const {
  getAllEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
} = require("../controllers/equipmentController");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect); // is file ke saare routes ke liye login zaroori

router.get("/", getAllEquipment);
router.get("/:id", getEquipmentById);
router.post("/", adminOnly, createEquipment);
router.put("/:id", adminOnly, updateEquipment);
router.delete("/:id", adminOnly, deleteEquipment);

module.exports = router;
