// User profile aur admin ka user management
const User = require("../models/User");

// Frontend ko password kabhi nahi bhejte
const userData = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role });

// PUT /api/users/me  (apna profile update karo)
// body: { name, email, currentPassword, newPassword }
// Password badalna ho to currentPassword dena zaroori hai
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name.trim();

    if (email && email.toLowerCase() !== user.email) {
      const taken = await User.findOne({ email: email.toLowerCase() });
      if (taken) {
        res.status(400);
        throw new Error("This email is already in use");
      }
      user.email = email.toLowerCase();
    }

    if (newPassword) {
      if (!currentPassword || !(await user.matchPassword(currentPassword))) {
        res.status(400);
        throw new Error("Current password is wrong");
      }
      if (newPassword.length < 6) {
        res.status(400);
        throw new Error("New password must be at least 6 characters");
      }
      user.password = newPassword; // pre-save hook isse hash kar dega
    }

    await user.save();
    res.json(userData(user));
  } catch (error) {
    next(error);
  }
};

// GET /api/users  (sirf admin)
const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: 1 }).select("-password");
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/:id/role  (sirf admin)
// body: { role: "admin" | "technician" }
const updateRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["admin", "technician"].includes(role)) {
      res.status(400);
      throw new Error("Role must be admin or technician");
    }

    // Admin apna hi role na badal sake, warna koi lockout ho sakta hai
    if (req.params.id === String(req.user._id)) {
      res.status(400);
      throw new Error("You cannot change your own role");
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    user.role = role;
    await user.save();
    res.json(userData(user));
  } catch (error) {
    next(error);
  }
};

module.exports = { updateProfile, listUsers, updateRole };
