const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Transaction = require("../models/Transactions");
const { sendMessage } = require("../services/messenger");
const { creditMessage, paymentMessage } = require("../utils/message");

const validId = (id) => mongoose.Types.ObjectId.isValid(id);
const round2 = (n) => Math.round(n * 100) / 100;

const CASH_NOTICE = "Cash sale completed. No Udhaar recorded, no message sent.";

// POST /api/transactions
// body: { type: "credit" | "cash" | "payment", customerId, productName, amount, note }
exports.createTransaction = async (req, res) => {
  try {
    const { customerId, type, productName, amount, note } = req.body;

    if (!["credit", "cash", "payment"].includes(type)) {
      return res.status(400).json({ message: "Type must be credit, cash or payment" });
    }
    const amt = round2(Number(amount));
    if (!Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    // RULE: cash sales are never saved and never messaged. Return before touching the database.
    if (type === "cash") {
      return res.json({ recorded: false, notice: CASH_NOTICE });
    }

    if (!validId(customerId)) return res.status(400).json({ message: "Select a valid customer" });

    const item = type === "payment" ? "Payment received" : (productName || "").trim();
    if (!item) return res.status(400).json({ message: "Product / item name is required" });

    // Atomic update: no lost updates even if two entries arrive at the same time
    const delta = type === "credit" ? amt : -amt;
    const customer = await Customer.findOneAndUpdate(
      { _id: customerId, shopkeeper: req.user._id },
      { $inc: { currentBalance: delta } },
      { new: true }
    );
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const newBalance = round2(customer.currentBalance);
    const prevBalance = round2(newBalance - delta);

    let transaction;
    try {
      transaction = await Transaction.create({
        shopkeeper: req.user._id,
        customer: customer._id,
        type,
        productName: item,
        amount: amt,
        prevBalance,
        newBalance,
        note,
      });
    } catch (err) {
      // Undo the balance change so the ledger and balance never disagree
      await Customer.updateOne({ _id: customer._id }, { $inc: { currentBalance: -delta } });
      throw err;
    }

    // Build and send the message. A failed message never undoes the saved entry.
    const common = {
      customerName: customer.name,
      amount: amt,
      newBalance,
      storeName: req.user.shopName,
      storePhone: req.user.phone,
      when: transaction.createdAt,
    };
    const body =
      type === "credit"
        ? creditMessage({ ...common, productName: item, prevBalance })
        : paymentMessage(common);

    const result = await sendMessage({ to: customer.phone, body });

    transaction.messageBody = body;
    transaction.messageStatus = result.status;
    transaction.messageError = result.error;
    await transaction.save();

    res.status(201).json({
      recorded: true,
      transaction,
      balance: newBalance,
      message: { ...result, body },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/customers/:customerId/transactions  (the ledger / statement)
exports.getCustomerTransactions = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!validId(customerId)) return res.status(400).json({ message: "Invalid customer id" });

    const customer = await Customer.findOne({ _id: customerId, shopkeeper: req.user._id });
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const transactions = await Transaction.find({
      shopkeeper: req.user._id,
      customer: customer._id,
    }).sort({ createdAt: -1 });

    res.json({ customer, balance: customer.currentBalance, transactions });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// GET /api/summary
exports.getSummary = async (req, res) => {
  try {
    const [row] = await Customer.aggregate([
      { $match: { shopkeeper: req.user._id } },
      {
        $group: {
          _id: null,
          totalOutstanding: { $sum: { $cond: [{ $gt: ["$currentBalance", 0] }, "$currentBalance", 0] } },
          totalAdvance: { $sum: { $cond: [{ $lt: ["$currentBalance", 0] }, { $multiply: ["$currentBalance", -1] }, 0] } },
          customersWithDues: { $sum: { $cond: [{ $gt: ["$currentBalance", 0] }, 1, 0] } },
          totalCustomers: { $sum: 1 },
        },
      },
    ]);

    res.json({
      totalOutstanding: round2(row?.totalOutstanding || 0),
      totalAdvance: round2(row?.totalAdvance || 0),
      customersWithDues: row?.customersWithDues || 0,
      totalCustomers: row?.totalCustomers || 0,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};