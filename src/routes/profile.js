const express = require("express");
const userAuth = require("../middlewares/userAuth");
const User = require("../models/user");
const bcrypt = require("bcrypt");

const profileRouter = express.Router();

profileRouter.get("/profile/view", userAuth, (req, res) => {
  try {
    const user = req.user;
    res.send(user);
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

profileRouter.patch("/profile/update", userAuth, async (req, res) => {
  try {
    const user = req.user;
    const data = req.body;
    const allowedUpdates = ["name", "phone"];
    const isUpdateAllowed = Object.keys(data).every((k) =>
      allowedUpdates.includes(k),
    );
    if (!isUpdateAllowed) {
      throw new Error("Invalid updates");
    }
    const updatedUser = await User.findByIdAndUpdate(user._id, data, {
      returnDocument: "after",
      runValidators: true,
    });
    res.send(updatedUser);
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

profileRouter.patch("/profile/password", userAuth, async (req, res) => {
  try {
    const user = req.user;
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
        throw new Error("Please provide both old and new passwords");  
    }
    const isPasswordValid = await bcrypt.compare(
      oldPassword,
      user.password
    );
    if (!isPasswordValid) {
      throw new Error("Old password is incorrect");
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    res.send({ message: "Password updated successfully" });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});


module.exports = profileRouter;
