const express = require("express");
const userAuth = require("../middlewares/userAuth");
const Order = require("../models/order");

const chitthiRouter = express.Router();

chitthiRouter.get("/order/:orderId/chitthi", userAuth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ orderId }).select(
      "orderId assignedKarigar product.productName product.goldType product.goldColour product.size product.length chitthi createdAt"
    );
    if (!order) {
      throw new Error("Order not found.");
    }
    res.status(200).send({
      success: true,
      orderId: order.orderId,
      assignedKarigar: order.assignedKarigar,
      productName: order.product?.productName,
      goldType: order.product?.goldType,
      goldColour: order.product?.goldColour,
      size: order.product?.size,
      length: order.product?.length,
      createdAt: order.createdAt,
      chitthi: order.chitthi || null,
    });
  } catch (err) {
    res.status(404).send({
      success: false,
      message: err.message,
    });
  }
});

chitthiRouter.patch("/order/:orderId/chitthi", userAuth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const data = req.body;
    const allowedUpdates = [
      "orderDate",
      "deliveryDate",
      "quantity",
      "grossWeight",
      "closure",
      "remarks",
      "naturalDiamondWeight",
      "labGrownDiamondWeight",
      "preciousStoneWeight",
      "semiPreciousStoneWeight",
      "gemStoneWeight",
      "pearlWeight",
    ];
    const isUpdateAllowed = Object.keys(data).every((field) =>
      allowedUpdates.includes(field)
    );
    if (!isUpdateAllowed) {
      throw new Error("Invalid update fields.");
    }
    const order = await Order.findOne({ orderId });
    if (!order) {
      throw new Error("Order not found.");
    }
    order.chitthi = {
      ...(order.chitthi ? order.chitthi.toObject() : {}),
      ...data,
    };
    await order.save();
    res.status(200).send({
      success: true,
      message: "Karigar chitthi saved successfully.",
      chitthi: order.chitthi,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

module.exports = chitthiRouter;