// Roz ek baar chalne wala job (cron):
// 1) sabke status update karta hai (Active / Due Soon / Overdue)
// 2) jinki date 30 din ke andar hai unki email bhejta hai
const cron = require("node-cron");
const Equipment = require("../models/Equipment");
const calcStatus = require("../utils/calcStatus");
const sendEmail = require("../utils/sendEmail");

const runAlertCheck = async () => {
  console.log("Running due date check...");

  const all = await Equipment.find({ nextDueDate: { $exists: true } });

  // Status refresh
  for (const item of all) {
    const newStatus = calcStatus(item.nextDueDate, item.status);
    if (newStatus !== item.status) {
      item.status = newStatus;
      await item.save();
    }
  }

  // Jinko alert bhejna hai
  const needAttention = all.filter((e) => e.status === "Due Soon" || e.status === "Overdue");
  if (needAttention.length === 0) return;

  const lines = needAttention.map(
    (e) =>
      `- ${e.assetId} | ${e.name} | ${e.department} | Due: ${new Date(e.nextDueDate).toDateString()} | ${e.status}`
  );

  await sendEmail({
    to: process.env.ALERT_TO_EMAIL,
    subject: `Calibration Alert: ${needAttention.length} device(s) need attention`,
    text: `These devices are due or overdue:\n\n${lines.join("\n")}`,
  });
};

const startAlertJob = () => {
  const schedule = process.env.ALERT_CRON || "0 8 * * *";
  cron.schedule(schedule, () => {
    runAlertCheck().catch((err) => console.error("Alert job failed:", err.message));
  });
  console.log(`Alert job scheduled (${schedule})`);
};

module.exports = { startAlertJob, runAlertCheck };
