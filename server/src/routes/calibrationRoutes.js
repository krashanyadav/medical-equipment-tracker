const express = require("express");
const { addCalibration, getAllCalibrations } = require("../controllers/calibrationController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, getAllCalibrations);
router.post("/", protect, addCalibration);

module.exports = router;
