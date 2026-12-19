// Server ki starting file
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { startAlertJob } = require("./jobs/dueDateAlerts");

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  startAlertJob();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
