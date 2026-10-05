// routes/hsn.js
const express = require("express");
const HsnCode = require("../models/hsnCode");
const userAuth = require("../middlewares/userAuth");

const hsnRouter = express.Router();
const ALLOWED = ["name", "code", "gstRate", "isActive"];

// List. Default: active only. ?all=true for the management table.
hsnRouter.get("/hsn", userAuth, async (req, res) => {
  try {
    const filter = req.query.all === "true" ? {} : { isActive: true };
    const hsnCodes = await HsnCode.find(filter).sort({ name: 1 });
    res.status(200).send({ success: true, hsnCodes });
  } catch (err) {
    res.status(400).send({ success: false, message: err.message });
  }
});

hsnRouter.post("/hsn", userAuth, async (req, res) => {
  try {
    const { name, code, gstRate } = req.body;
    if (!name || !code || gstRate === undefined || gstRate === "")
      throw new Error("Name, HSN code and GST rate are required.");
    if (Number(gstRate) < 0) throw new Error("GST rate cannot be negative.");

    const hsn = await HsnCode.create({
      name,
      code: String(code).trim(),
      gstRate: Number(gstRate),
    });
    res.status(201).send({ success: true, message: "HSN code added.", hsn });
  } catch (err) {
    const message =
      err.code === 11000 ? "An HSN entry with this name already exists." : err.message;
    res.status(400).send({ success: false, message });
  }
});

hsnRouter.patch("/hsn/:id", userAuth, async (req, res) => {
  try {
    const data = req.body;
    if (!Object.keys(data).every((f) => ALLOWED.includes(f)))
      throw new Error("Invalid update fields.");
    if (data.gstRate !== undefined) data.gstRate = Number(data.gstRate);

    const hsn = await HsnCode.findById(req.params.id);
    if (!hsn) throw new Error("HSN code not found.");
    Object.assign(hsn, data);
    await hsn.save();
    res.status(200).send({ success: true, message: "HSN code updated.", hsn });
  } catch (err) {
    const message =
      err.code === 11000 ? "An HSN entry with this name already exists." : err.message;
    res.status(400).send({ success: false, message });
  }
});

hsnRouter.delete("/hsn/:id", userAuth, async (req, res) => {
  try {
    const hsn = await HsnCode.findByIdAndDelete(req.params.id);
    if (!hsn)
      return res.status(404).send({ success: false, message: "HSN code not found." });
    res.status(200).send({ success: true, message: "HSN code deleted." });
  } catch (err) {
    res.status(500).send({ success: false, message: "Failed to delete HSN code." });
  }
});

module.exports = hsnRouter;
// app.js:  app.use("/", require("./routes/hsn"));