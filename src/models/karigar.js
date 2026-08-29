const mongoose = require("mongoose");

const karigarSchema = new mongoose.Schema(
  {
    karigarId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    panNumber: {
      type: String
    },
    address: {
      type: String
    }
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Karigar", karigarSchema);