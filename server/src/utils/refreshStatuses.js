// Har read se pehle status ko tazza karta hai.
// Warna due date nikal jaane ke baad bhi status "Active" dikhta rehta jab tak cron na chale.
const Equipment = require("../models/Equipment");
const calcStatus = require("./calcStatus");

const refreshStatuses = async () => {
  const items = await Equipment.find({ nextDueDate: { $exists: true } });
  for (const item of items) {
    const next = calcStatus(item.nextDueDate, item.status);
    if (next !== item.status) {
      item.status = next;
      await item.save();
    }
  }
};

module.exports = refreshStatuses;
