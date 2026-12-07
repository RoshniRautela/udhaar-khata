const mongoose = require("mongoose");
const Transaction = require("../models/Transactions");

// Returns a Map: customerId (string) -> balance (credit minus payment)
exports.getBalances = async (shopkeeperId, customerId = null) => {
  const match = { shopkeeper: new mongoose.Types.ObjectId(shopkeeperId) };
  if (customerId) match.customer = new mongoose.Types.ObjectId(customerId);

  const rows = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$customer",
        balance: {
          $sum: { $cond: [{ $eq: ["$type", "credit"] }, "$amount", { $multiply: ["$amount", -1] }] },
        },
      },
    },
  ]);

  return new Map(rows.map((r) => [String(r._id), r.balance]));
};