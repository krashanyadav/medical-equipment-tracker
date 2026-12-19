const express = require("express");
const { updateProfile, listUsers, updateRole } = require("../controllers/userController");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect); // is file ke saare routes ke liye login zaroori

router.put("/me", updateProfile);
router.get("/", adminOnly, listUsers);
router.put("/:id/role", adminOnly, updateRole);

module.exports = router;
