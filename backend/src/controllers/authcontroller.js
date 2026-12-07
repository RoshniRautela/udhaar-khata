const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

exports.register = async (req, res) => {
  try {
    const { name, shopName, phone, password } = req.body;

    if (!name || !shopName || !phone || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const exists = await User.findOne({ phone });
    if (exists) {
      return res.status(409).json({ message: "Phone already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, shopName, phone, password: hashed });

    res.status(201).json({
      token: signToken(user._id),
      user: { 
        id: user._id, 
        name: user.name, 
        shopName: user.shopName, 
        phone: user.phone 
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const user = await User.findOne({ phone });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid phone or password" });
    }

    res.json({
      token: signToken(user._id),
      user: { 
        id: user._id, 
        name: user.name, 
        shopName: user.shopName, 
        phone: user.phone 
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: req.user });
};