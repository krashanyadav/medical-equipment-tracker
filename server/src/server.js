// Server ki starting file
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { startAlertJob } = require("./jobs/dueDateAlerts");

const authRoutes = require("./routes/authRoutes");
const equipmentRoutes = require("./routes/equipmentRoutes");
const calibrationRoutes = require("./routes/calibrationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

// Middlewares
app.use(cors({
    origin: " https://medical-equipment-tracker-tlmg-zeta.vercel.app",
    credentials: true
}));
app.use(express.json());

// Routes
app.get("/", (req, res) => res.send("Calibration Tracker API running"));
app.use("/api/auth", authRoutes);
app.use("/api/equipment", equipmentRoutes);
app.use("/api/calibrations", calibrationRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Errors (hamesha routes ke baad)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  startAlertJob();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
