const express = require("express");
const Notification = require("../models/notification");
const userAuth = require("../middlewares/userAuth");

const notificationRouter = express.Router();

notificationRouter.get("/notifications", userAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.status(200).send({ success: true, notifications });
  } catch (err) {
    res.status(400).send({ success: false, message: err.message });
  }
});

notificationRouter.patch("/notifications/:id/read", userAuth, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { read: true });
    res.status(200).send({ success: true });
  } catch (err) {
    res.status(400).send({ success: false, message: err.message });
  }
});

module.exports = notificationRouter;