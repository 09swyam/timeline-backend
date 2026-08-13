const express = require("express");
const userAuth = require("../middlewares/userAuth");
const Karigar = require("../models/karigar");

const karigarRouter = express.Router();

karigarRouter.post("/karigar", userAuth, async (req, res) => {
  try {
    const { karigarId, name, phone } = req.body;
    if (!karigarId || !name || !phone) {
      throw new Error("All are required fields");
    }
    const karigar = new Karigar(req.body);
    await karigar.save();
    res.send({ message: "Karigar created successfully", karigar: karigar });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

karigarRouter.get("/karigar", userAuth, async (req, res) => {
  try {
    const karigars = await Karigar.find();
    res.send({ karigars: karigars });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

karigarRouter.get("/karigar/:karigarId", userAuth, async (req, res) => {
  try {
    const { karigarId } = req.params;
    const karigar = await Karigar.findOne({ karigarId: karigarId });
    if (!karigar) {
      throw new Error("Karigar not found");
    }
    res.send({ karigar: karigar });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

karigarRouter.delete("/karigar/:karigarId", userAuth, async (req, res) => {
  try {
    const { karigarId } = req.params;
    const karigar = await Karigar.findOneAndUpdate(
      { karigarId },
      { isActive: false },
      {
        new: true,
        runValidators: true,
      },
    );
    if (!karigar) {
      throw new Error("Karigar not found");
    }
    res.send({
      message: "Karigar deleted successfully",
      karigar,
    });
  } catch (err) {
    res.status(400).send({
      Error: err.message,
    });
  }
});

karigarRouter.patch("/karigar/:karigarId", userAuth, async (req, res) => {
  try {
    const { karigarId } = req.params;
    const karigar = await Karigar.findOne({ karigarId: karigarId });
    if (!karigar) {
      throw new Error("Karigar not found");
    }
    const data = req.body;
    const allowedUpdates = ["name", "phone", "isActive"];
    const isUpdateAllowed = Object.keys(data).every((key) =>
      allowedUpdates.includes(key),
    );
    if (!isUpdateAllowed) {
      throw new Error("Invalid Updates");
    }
    const updatedKarigar = await Karigar.findOneAndUpdate({ karigarId }, data, {
      new: true,
      runValidators: true,
    });
    if (!updatedKarigar) {
      throw new Error("Karigar not found");
    }
    res.send({
      message: "Karigar updated successfully",
      karigar: updatedKarigar,
    });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

module.exports = karigarRouter;
