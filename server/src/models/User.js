// User model: login karne wale log (admin ya technician)
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    // admin = sab kuch kar sakta hai, technician = calibration add kar sakta hai
    role: { type: String, enum: ["admin", "technician"], default: "technician" },
  },
  { timestamps: true }
);

// Save hone se pehle password ko hash kar do
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Login ke time password match karne ke liye
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
