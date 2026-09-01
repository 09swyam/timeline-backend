const mongoose = require("mongoose");

const purchaseSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      default: Date.now,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    rate: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const inventorySchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    unit: {
      type: String,
      required: true,
      trim: true,
    },

    purchaseDetails: {
      type: [purchaseSchema],
      default: [],
    },

  },
  {
    timestamps: true,
  }
);

const Inventory = mongoose.model("Inventory", inventorySchema);

module.exports = Inventory;