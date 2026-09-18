const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ["sevenDay", "threeDay", "dueDay"],
      required: true,
    },
    read: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true }, // createdAt + 7 days
  },
  { timestamps: true },
);

// Mongo TTL index — document khud delete ho jayega expiresAt ke baad
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Notification", notificationSchema);