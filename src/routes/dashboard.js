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
      paymentStatus: "Paid", // Agar schema me "Completed" hai to ise "Completed" kar dena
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
    // Current Month Filter (Only for Recent Orders)
    const now = new Date();
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );
    const recentOrders = await Order.find({
      createdAt: {
        $gte: startOfMonth,
        $lt: endOfMonth,
      },
    })
      .sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      dashboard: {
        totalOrders,
        offlineOrders,
        shopifyOrders,
        pendingPayments,
        completedPayments,
        totalRevenue: revenue.length ? revenue[0].totalRevenue : 0,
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