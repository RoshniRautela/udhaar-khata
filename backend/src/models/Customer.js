const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    shopkeeper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    currentBalance: { type: Number, default: 0 }, // > 0 means the customer owes you
  },
  { timestamps: true }
);

customerSchema.index(
  { shopkeeper: 1, phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: "string", $gt: "" } } }
);

module.exports = mongoose.model("Customer", customerSchema);