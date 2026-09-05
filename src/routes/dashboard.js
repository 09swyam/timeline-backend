const express = require("express");
const Order = require("../models/order");
const userAuth = require("../middlewares/userAuth");

const dashboardRouter = express.Router();

dashboardRouter.get("/dashboard", userAuth, async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();

    const offlineOrders = await Order.countDocuments({
      orderSource: "Offline",
    });

    const shopifyOrders = await Order.countDocuments({
      orderSource: "Shopify",
    });

    const pendingPayments = await Order.countDocuments({
      paymentStatus: "Pending",
    });

    const completedPayments = await Order.countDocuments({
      paymentStatus: "Paid",
    });

    const revenue = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const advance = await Order.aggregate([
      {
        $group: {
          _id: null,
          advanceReceived: {
            $sum: "$advanceReceived",
          },
        },
      },
    ]);

    // ---------------------------------------------------------
    // Orders from 1st April 2026 onwards
    // Latest orders will appear at the top
    // ---------------------------------------------------------
    const startDate = new Date("2026-04-01T00:00:00.000Z");

    const recentOrders = await Order.find({
      createdAt: {
        $gte: startDate,
      },
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      dashboard: {
        totalOrders,
        offlineOrders,
        shopifyOrders,
        pendingPayments,
        completedPayments,
        totalRevenue: revenue.length
          ? revenue[0].totalRevenue
          : 0,
        advanceReceived: advance.length
          ? advance[0].advanceReceived
          : 0,
      },
      recentOrders,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

module.exports = dashboardRouter;