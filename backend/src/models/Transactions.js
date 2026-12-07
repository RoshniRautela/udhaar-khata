const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    shopkeeper: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User", 
      required: true, 
      index: true 
    },
    customer: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "Customer", 
      required: true, 
      index: true 
    },
    type: { 
      type: String, 
      enum: ["credit", "payment"], 
      required: true 
    },
    amount: { 
      type: Number, 
      required: true, 
      min: [0.01, "Amount must be greater than 0"] 
    },
    note: { type: String, trim: true, maxlength: 200 },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);