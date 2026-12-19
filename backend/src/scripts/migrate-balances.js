require("dotenv").config();
const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Transaction = require("../models/Transaction");

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const c of await Customer.find()) {
    let bal = 0;
    const txs = await Transaction.find({ customer: c._id }).sort({ createdAt: 1 });
    for (const t of txs) {
      const prev = bal;
      bal = Math.round((bal + (t.type === "credit" ? t.amount : -t.amount)) * 100) / 100;
      t.prevBalance = prev;
      t.newBalance = bal;
      t.productName = t.productName || t.note || (t.type === "credit" ? "Credit" : "Payment received");
      t.messageStatus = "skipped";
      await t.save();
    }
    c.currentBalance = bal;
    await c.save();
  }
  console.log("Migration done");
  process.exit(0);
})();