const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    shopkeeper: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    type: { type: String, enum: ["credit", "payment"], required: true },
    productName: { type: String, required: true, trim: true, maxlength: 200 },
    amount: { type: Number, required: true, min: 0.01 },
    prevBalance: { type: Number, required: true },
    newBalance: { type: Number, required: true },
    note: { type: String, trim: true, maxlength: 200 },
    messageBody: String,
    messageStatus: {
      type: String,
      enum: ["pending", "sent", "simulated", "link", "failed", "skipped"],
      default: "pending",
    },
    messageError: String,
  },
  { timestamps: true } // createdAt is the transaction timestamp
);

transactionSchema.index({ customer: 1, createdAt: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);