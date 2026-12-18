// Helper: nextDueDate dekh kar status nikalta hai
const DAY = 24 * 60 * 60 * 1000;

const calcStatus = (nextDueDate, currentStatus) => {
  if (currentStatus === "Out of Service") return "Out of Service";
  if (!nextDueDate) return "Active";

  const daysLeft = Math.ceil((new Date(nextDueDate) - new Date()) / DAY);
  if (daysLeft < 0) return "Overdue";
  if (daysLeft <= 30) return "Due Soon";
  return "Active";
};

module.exports = calcStatus;
