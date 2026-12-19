const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Transaction = require("../models/Transactions");

const validId = (id) => mongoose.Types.ObjectId.isValid(id);
const round2 = (n) => Math.round(n * 100) / 100;
const validPhone = (p) => String(p || "").replace(/\D/g, "").length >= 10;

exports.createCustomer = async (req, res) => {
  try {
    const { name, phone, address, openingBalance } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: "Name is required" });
    if (!validPhone(phone)) return res.status(400).json({ message: "A valid phone number is required" });

    const opening = round2(Number(openingBalance) || 0);
    if (opening < 0) return res.status(400).json({ message: "Opening balance cannot be negative" });

    const customer = await Customer.create({
      shopkeeper: req.user._id,
      name,
      phone,
      address,
      currentBalance: opening,
    });

    // Existing dues from the paper notebook become the first ledger entry (no message sent)
    if (opening > 0) {
      await Transaction.create({
        shopkeeper: req.user._id,
        customer: customer._id,
        type: "credit",
        productName: "Opening balance",
        amount: opening,
        prevBalance: 0,
        newBalance: opening,
        messageStatus: "skipped",
      });
    }

    res.status(201).json(customer);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A customer with this phone already exists" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { shopkeeper: req.user._id };
    if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

    res.json(await Customer.find(filter).sort({ createdAt: -1 }));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCustomer = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
    const customer = await Customer.findOne({ _id: req.params.id, shopkeeper: req.user._id });
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Name, phone and address only. The balance can change only through transactions.
exports.updateCustomer = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
    const { name, phone, address } = req.body;
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, shopkeeper: req.user._id },
      { name, phone, address },
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "A customer with this phone already exists" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteCustomer = async (req, res) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid id" });
    const customer = await Customer.findOneAndDelete({ _id: req.params.id, shopkeeper: req.user._id });
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    await Transaction.deleteMany({ customer: customer._id, shopkeeper: req.user._id });
    res.json({ message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};