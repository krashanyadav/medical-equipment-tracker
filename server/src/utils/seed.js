// Demo data daalne ke liye: npm run seed
// Ye admin user + 5 sample devices bana deta hai
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Equipment = require("../models/Equipment");
const Calibration = require("../models/Calibration");
const calcStatus = require("./calcStatus");

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  await User.deleteMany();
  await Equipment.deleteMany();
  await Calibration.deleteMany();

  await User.create({ name: "Admin", email: "admin@hospital.com", password: "admin123", role: "admin" });
  await User.create({ name: "Technician", email: "tech@hospital.com", password: "tech123", role: "technician" });

  const samples = [
    { assetId: "BME-001", name: "Ventilator", model: "V60", department: "ICU", due: 200 },
    { assetId: "BME-002", name: "ECG Machine", model: "ECG-12", department: "Cardiology", due: 20 },
    { assetId: "BME-003", name: "Infusion Pump", model: "IP-300", department: "Ward A", due: -10 },
    { assetId: "BME-004", name: "Defibrillator", model: "DF-5", department: "Emergency", due: 5 },
    { assetId: "BME-005", name: "Patient Monitor", model: "PM-9", department: "ICU", due: 120 },
  ];

  for (const s of samples) {
    const nextDueDate = daysFromNow(s.due);
    await Equipment.create({
      assetId: s.assetId,
      name: s.name,
      model: s.model,
      department: s.department,
      calibrationFrequencyDays: 365,
      lastCalibratedOn: daysFromNow(s.due - 365),
      nextDueDate,
      status: calcStatus(nextDueDate, "Active"),
    });
  }

  console.log("Seed done. Login: admin@hospital.com / admin123");
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
