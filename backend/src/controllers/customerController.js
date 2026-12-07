const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const { getBalances } = require("../utils/balance");
const Transaction = require("../models/Transactions");

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

exports.createCustomer = async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    if (!name) return res.status(400).json({ message: "Name is required" });

    const customer = await Customer.create({
      shopkeeper: req.user._id,
      name,
      phone,
      address,
    });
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
    if (search) filter.name = { $regex: search, $options: "i" };

    const customers = await Customer.find(filter).sort({ createdAt: -1 });
    const balances = await getBalances(req.user._id);

    res.json(
      customers.map((c) => ({ ...c.toObject(), balance: balances.get(String(c._id)) || 0 }))
    );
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
    await Transaction.deleteMany({ customer: customer._id, shopkeeper: req.user._id });
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};