const express = require("express");
const bcrypt = require("bcrypt");
const validator = require("validator");
const User = require("../models/user");
const userAuth = require("../middlewares/userAuth");
const adminAuth = require("../middlewares/adminAuth");

const adminRouter = express.Router();

adminRouter.post("/admin/add-user", userAuth, adminAuth, async (req, res) => {
  try {
    const { name, userId, password, phone, role } = req.body;

    if (!name || !userId || !password) {
      throw new Error("Name, userId and password are required");
    }

    if (!validator.isStrongPassword(password)) {
      throw new Error(
        "Password must be at least 8 characters with uppercase, lowercase, number and symbol"
      );
    }

    if (phone && !validator.isMobilePhone(phone, "any")) {
      throw new Error("Invalid phone number");
    }

    if (role && !["Admin", "Employee"].includes(role)) {
      throw new Error("Invalid role");
    }

    const existing = await User.findOne({ userId: userId.trim() });
    if (existing) {
      throw new Error("userId already exists");
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      userId,
      password: passwordHash,
      phone,
      role: role || "Employee",
    });
    await user.save();

    res.status(201).send({
      message: "User added successfully",
      user: {
        _id: user._id,
        name: user.name,
        userId: user.userId,
        role: user.role,
        phone: user.phone,
      },
    });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

module.exports = adminRouter;