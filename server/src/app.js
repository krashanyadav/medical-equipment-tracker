// Express app (routes + middleware). Server start karne ka kaam server.js karta hai,
// taaki tests bina database start kiye is app ko import kar sakein.
const express = require("express");
const cors = require("cors");

const { notFound, errorHandler } = require("./middleware/errorHandler");
const authRoutes = require("./routes/authRoutes");
const equipmentRoutes = require("./routes/equipmentRoutes");
const calibrationRoutes = require("./routes/calibrationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

// Middlewares
app.use(cors({ 
    origin: process.env.CLIENT_URL,
    credentials:true,
    
 }));

app.use(express.json());

// Routes
app.get("/", (req, res) => res.send("Calibration Tracker API running"));
app.use("/api/auth", authRoutes);
app.use("/api/equipment", equipmentRoutes);
app.use("/api/calibrations", calibrationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);

// Errors (hamesha routes ke baad)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
