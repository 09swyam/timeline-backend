// scripts/backfillCustomerState.js
const mongoose = require("mongoose");
const Order = require("../models/order");
require("dotenv").config();

async function backfill() {
  await mongoose.connect(process.env.MONGO_URI);

  const orders = await Order.find({
    $or: [
      { "customer.state": { $exists: false } },
      { "customer.state": "" },
      { "customer.state": null },
    ],
  });

  let updated = 0;

  for (const order of orders) {
    const invoiceState = order.invoice?.[0]?.customerState;
    if (invoiceState && invoiceState.trim()) {
      order.customer.state = invoiceState.trim();
      await order.save();
      updated++;
    }
  }

  console.log(`Backfill done. ${updated} orders updated out of ${orders.length} checked.`);
  process.exit(0);
}

backfill();