const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Transaction = require("../models/Transactions");
const { getBalances } = require("../utils/balance");

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// Confirms the customer exists AND belongs to the logged-in shopkeeper
const findOwnCustomer = (customerId, shopkeeperId) =>
  Customer.findOne({ _id: customerId, shopkeeper: shopkeeperId });

exports.addTransaction = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!validId(customerId)) return res.status(400).json({ message: "Invalid customer id" });

    const customer = await findOwnCustomer(customerId, req.user._id);
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const { type, amount, note, date } = req.body;
    if (!["credit", "payment"].includes(type)) {
      return res.status(400).json({ message: "Type must be 'credit' or 'payment'" });
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    const transaction = await Transaction.create({
      shopkeeper: req.user._id,
      customer: customer._id,
      type,
      amount: amt,
      note,
      date: date || undefined,
    });

    const balance = (await getBalances(req.user._id, customer._id)).get(String(customer._id)) || 0;
    res.status(201).json({ transaction, balance });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCustomerTransactions = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!validId(customerId)) return res.status(400).json({ message: "Invalid customer id" });

    const customer = await findOwnCustomer(customerId, req.user._id);
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const transactions = await Transaction.find({
      shopkeeper: req.user._id,
      customer: customer._id,
    }).sort({ date: -1, createdAt: -1 });

    const balance = (await getBalances(req.user._id, customer._id)).get(String(customer._id)) || 0;
    res.json({ customer, balance, transactions });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteTransaction = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });

    const deleted = await Transaction.findOneAndDelete({
      _id: req.params.id,
      shopkeeper: req.user._id,
    });
    if (!deleted) return res.status(404).json({ message: "Transaction not found" });
    res.json({ message: "Transaction deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getSummary = async (req, res) => {
  try {
    const balances = await getBalances(req.user._id);

    let totalOutstanding = 0; // customers who owe you
    let totalAdvance = 0;     // customers who paid ahead
    let customersWithDues = 0;
    for (const b of balances.values()) {
      if (b > 0) { totalOutstanding += b; customersWithDues++; }
      else if (b < 0) totalAdvance += -b;
    }

    const totalCustomers = await Customer.countDocuments({ shopkeeper: req.user._id });
    res.json({ totalOutstanding, totalAdvance, customersWithDues, totalCustomers });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};