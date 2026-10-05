const mongoose = require("mongoose");

const hsnCodeSchema = new mongoose.Schema(
  {
    // Product description shown in dropdowns (e.g. "PLAIN GOLD JEWELLERY")
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    // HSN code (kept as String: leading zeros / 4-8 digits)
    code: { type: String, required: true, trim: true },
    // Total GST % (e.g. 3, 1.5, 0.25). Split into CGST/SGST or IGST at invoice time.
    gstRate: { type: Number, required: true, min: 0, max: 100 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("HsnCode", hsnCodeSchema);
