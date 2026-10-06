const express = require("express");
const Order = require("../models/order");
const Karigar = require("../models/karigar");
const Inventory = require("../models/inventory"); // adjust path/name if different
const defaultTimeline = require("../utils/defaultTimeline");
const userAuth = require("../middlewares/userAuth");

const orderRouter = express.Router();

// ---------------------------------------------------------------------------
// READY-MADE STOCK SYNC
// Adds / updates / removes the "SOLD" entry (negative quantity) in the
// finished-goods inventory item chosen on the order.
// Idempotent: the entry is identified by "[orderId]" inside its reference.
//
//  readyMade && completed  -> entry exists (created or quantity updated)
//  otherwise               -> entry removed (stock given back)
// ---------------------------------------------------------------------------
const syncReadyMadeStock = async (order) => {
  if (!order.stockInventoryId) return;

  const item = await Inventory.findById(order.stockInventoryId);
  if (!item) throw new Error("Selected stock item not found.");

  const tag = `[${order.orderId}]`;
  const existing = item.purchaseDetails.find(
    (p) => p.reference && p.reference.includes(tag),
  );
  const shouldDeduct = order.readyMade && order.completed;

  if (shouldDeduct) {
    const inv = order.invoice?.[0] || {};
    const qty = Number(inv.grossWeight) || 0;
    if (qty <= 0) {
      throw new Error("Save the invoice with gross weight before completing.");
    }

    if (existing) {
      // keep in sync if gross weight changed
      existing.quantity = -qty;
    } else {
      // use current closing (average) rate so stock value reduces proportionally
      const totalQty = item.purchaseDetails.reduce(
        (t, p) => t + (Number(p.quantity) || 0),
        0,
      );
      const totalVal = item.purchaseDetails.reduce(
        (t, p) => t + (Number(p.quantity) || 0) * (Number(p.rate) || 0),
        0,
      );
      const rate = totalQty > 0 ? totalVal / totalQty : 0;

      item.purchaseDetails.push({
        reference: `SOLD Inv ${inv.invoiceNumber ?? "-"} - ${order.customer?.name} ${tag}`,
        date: new Date(),
        quantity: -qty,
        rate: Number(rate.toFixed(2)),
      });
    }
    await item.save();
  } else if (existing) {
    // order un-completed or no longer ready-made -> give the stock back
    item.purchaseDetails = item.purchaseDetails.filter((p) => p !== existing);
    await item.save();
  }
};

orderRouter.post("/order/offline", userAuth, async (req, res) => {
  try {
    const {
      customer,
      product,
      assignedKarigar,
      totalAmount,
      advanceReceived,
      paymentStatus,
      expectedDeliveryDate,
      actualDeliveryDate,
      additionalNotes,
      invoice,
      misslaneous,
      readyMade,
      stockInventoryId,
    } = req.body;

    if (!customer || !product) {
      throw new Error("Customer and product details are required.");
    }

    if (!customer.name || !customer.phone || !customer.deliveryAddress) {
      throw new Error("Customer details are incomplete.");
    }

    if (!product.productName) {
      throw new Error("Product name is required.");
    }

    if (advanceReceived !== undefined && advanceReceived < 0) {
      throw new Error("Advance amount cannot be negative.");
    }

    if (advanceReceived !== undefined && advanceReceived > totalAmount) {
      throw new Error("Advance amount cannot be greater than total amount.");
    }

    if (readyMade && !stockInventoryId) {
      throw new Error("Select the stock item for a ready-made order.");
    }

    if (assignedKarigar) {
      const karigar = await Karigar.findOne({
        karigarId: assignedKarigar,
        isActive: true,
      });

      if (!karigar) {
        throw new Error("Assigned karigar not found.");
      }
    }

    const orderId = `ORD${Date.now()}`;

    const timeline = defaultTimeline.map((stage) => ({
      ...stage,
      status: "Pending",
      startDate: null,
      completedDate: null,
      remarks: "",
    }));

    const order = new Order({
      orderId,
      orderSource: "Offline",
      customer,
      product,
      assignedKarigar,
      totalAmount,
      advanceReceived,
      paymentStatus,
      expectedDeliveryDate,
      actualDeliveryDate,
      additionalNotes,
      invoice,
      timeline,
      misslaneous,
      readyMade: !!readyMade,
      stockInventoryId: readyMade ? stockInventoryId : null,
    });

    await order.save();

    res.status(201).send({
      success: true,
      message: "Offline order created successfully.",
      order,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

orderRouter.patch("/order/:orderId", userAuth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const data = req.body;
    const allowedUpdates = [
      "customer",
      "product",
      "assignedKarigar",
      "totalAmount",
      "advanceReceived",
      "paymentStatus",
      "expectedDeliveryDate",
      "actualDeliveryDate",
      "additionalNotes",
      "invoice",
      "completed",
      "labourCharged",
      "challanNo",
      "challanDate",
      "readyMade",
      "stockInventoryId",
    ];
    const isUpdateAllowed = Object.keys(data).every((field) =>
      allowedUpdates.includes(field),
    );
    if (!isUpdateAllowed) {
      throw new Error("Invalid update fields.");
    }
    const order = await Order.findOne({ orderId });
    if (!order) {
      throw new Error("Order not found.");
    }
    if (data.assignedKarigar) {
      const karigar = await Karigar.findOne({
        karigarId: data.assignedKarigar,
        isActive: true,
      });
      if (!karigar) {
        throw new Error("Assigned karigar not found.");
      }
    }
    const totalAmount =
      data.totalAmount !== undefined ? data.totalAmount : order.totalAmount;
    const advanceReceived =
      data.advanceReceived !== undefined
        ? data.advanceReceived
        : order.advanceReceived;
    if (totalAmount <= 0) {
      throw new Error("Total amount must be greater than 0.");
    }
    if (advanceReceived < 0) {
      throw new Error("Advance amount cannot be negative.");
    }
    if (advanceReceived > totalAmount) {
      throw new Error("Advance amount cannot be greater than total amount.");
    }

    // If the stock item is being changed / readyMade switched off, give the
    // stock back to the OLD item first, then re-apply on the new one below.
    const stockChanged =
      data.stockInventoryId !== undefined &&
      data.stockInventoryId !== order.stockInventoryId;
    const readyMadeOff = data.readyMade === false && order.readyMade;
    if ((stockChanged || readyMadeOff) && order.stockInventoryId) {
      const wasCompleted = order.completed;
      order.completed = false;
      await syncReadyMadeStock(order); // removes entry from old item
      order.completed = wasCompleted;
    }

    Object.assign(order, data);

    if (order.readyMade && !order.stockInventoryId) {
      throw new Error("Select the stock item for a ready-made order.");
    }
    if (!order.readyMade) {
      order.stockInventoryId = null;
    }

    await syncReadyMadeStock(order); // add / update / remove deduction
    await order.save();

    res.status(200).send({
      success: true,
      message: "Order updated successfully.",
      order,
    });
  } catch (err) {
    console.error(err.stack);
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

orderRouter.patch(
  "/order/:orderId/timeline/:stageCode",
  userAuth,
  async (req, res) => {
    try {
      const { orderId, stageCode } = req.params;
      const data = req.body;
      const allowedUpdates = [
        "status",
        "startDate",
        "completedDate",
        "remarks",
      ];
      const isUpdateAllowed = Object.keys(data).every((field) =>
        allowedUpdates.includes(field),
      );
      if (!isUpdateAllowed) {
        throw new Error("Invalid update fields.");
      }
      const order = await Order.findOne({ orderId });
      if (!order) {
        throw new Error("Order not found.");
      }
      const stage = order.timeline.find(
        (stage) => stage.stageCode === stageCode,
      );
      if (!stage) {
        throw new Error("Timeline stage not found.");
      }
      if (
        data.status &&
        !["Pending", "In Progress", "Completed"].includes(data.status)
      ) {
        throw new Error("Invalid status.");
      }
      if (data.startDate && isNaN(new Date(data.startDate))) {
        throw new Error("Invalid start date.");
      }
      if (data.completedDate && isNaN(new Date(data.completedDate))) {
        throw new Error("Invalid completed date.");
      }
      if (data.startDate && data.completedDate) {
        if (new Date(data.completedDate) < new Date(data.startDate)) {
          throw new Error("Completed date cannot be before start date.");
        }
      }
      Object.keys(data).forEach((key) => {
        stage[key] = data[key];
      });
      await order.save();
      res.status(200).send({
        success: true,
        message: "Timeline stage updated successfully.",
        stage,
      });
    } catch (err) {
      res.status(400).send({
        success: false,
        message: err.message,
      });
    }
  },
);

orderRouter.get("/order", userAuth, async (req, res) => {
  try {
    let {
      page = 1,
      limit = 10,
      search = "",
      assignedKarigar,
      paymentStatus,
      orderSource,
      fromDate,
      toDate,
      timeFilter = "currentMonth",
    } = req.query;

    page = Number(page);
    limit = Number(limit);

    const filter = {};

    // Search
    if (search) {
      filter.$or = [
        { orderId: { $regex: search, $options: "i" } },
        { "customer.name": { $regex: search, $options: "i" } },
        { "customer.phone": { $regex: search, $options: "i" } },
      ];
    }

    // Other Filters
    if (assignedKarigar) {
      filter.assignedKarigar = assignedKarigar;
    }

    if (paymentStatus) {
      filter.paymentStatus = paymentStatus;
    }

    if (orderSource) {
      filter.orderSource = orderSource;
    }

    // Date Filter
    if (fromDate || toDate) {
      filter.createdAt = {};

      if (fromDate) {
        filter.createdAt.$gte = new Date(fromDate);
      }

      if (toDate) {
        const endDate = new Date(toDate);
        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }
    }

    // Default Current Month
    else if (timeFilter === "currentMonth") {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);

      const end = new Date();
      end.setMonth(end.getMonth() + 1);
      end.setDate(0);
      end.setHours(23, 59, 59, 999);

      filter.createdAt = {
        $gte: start,
        $lte: end,
      };
    }

    // timeFilter === "all" -> no createdAt filter applied

    const totalOrders = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).send({
      success: true,
      currentPage: page,
      totalPages: Math.ceil(totalOrders / limit),
      totalOrders,
      orders,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

orderRouter.get("/order/:orderId", userAuth, async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ orderId });
    if (!order) {
      throw new Error("Order not found.");
    }
    res.status(200).send({
      success: true,
      order,
    });
  } catch (err) {
    res.status(404).send({
      success: false,
      message: err.message,
    });
  }
});

orderRouter.delete("/order/:orderId", userAuth, async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({ orderId });

    if (!order) {
      return res.status(404).send({
        success: false,
        message: "Order not found.",
      });
    }

    // give the stock back before the order disappears
    order.completed = false;
    await syncReadyMadeStock(order);

    await order.deleteOne();

    res.status(200).send({
      success: true,
      message: "Order deleted successfully.",
    });
  } catch (err) {
    console.error("Delete order error:", err);

    res.status(500).send({
      success: false,
      message: "Failed to delete order.",
    });
  }
});

orderRouter.get("/customer/search", userAuth, async (req, res) => {
  try {
    const { phone } = req.query;

    if (!phone) {
      throw new Error("Phone number is required.");
    }

    // latest order with matching phone
    const order = await Order.findOne({ "customer.phone": phone.trim() }).sort({
      createdAt: -1,
    });

    if (!order) {
      return res.status(200).send({
        success: true,
        found: false,
        customer: null,
      });
    }

    res.status(200).send({
      success: true,
      found: true,
      customer: order.customer,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

orderRouter.get("/customer/stats/state-wise", userAuth, async (req, res) => {
  try {
    const stats = await Order.aggregate([
      {
        $addFields: {
          resolvedState: {
            $ifNull: [
              { $trim: { input: { $ifNull: ["$customer.state", ""] } } },
              {
                $ifNull: [
                  {
                    $trim: {
                      input: {
                        $ifNull: [
                          { $arrayElemAt: ["$invoice.customerState", 0] },
                          "",
                        ],
                      },
                    },
                  },
                  "Unknown",
                ],
              },
            ],
          },
          dedupeKey: {
            $cond: [
              {
                $and: [
                  { $ne: ["$customer.phone", null] },
                  { $ne: ["$customer.phone", ""] },
                  { $ne: ["$customer.phone", "0"] },
                  {
                    $ne: [
                      { $trim: { input: { $ifNull: ["$customer.phone", ""] } } },
                      "0",
                    ],
                  },
                ],
              },
              "$customer.phone",
              { $concat: ["no-phone-", "$orderId"] },
            ],
          },
        },
      },
      {
        $addFields: {
          resolvedState: {
            $cond: [
              { $eq: ["$resolvedState", ""] },
              "Unknown",
              "$resolvedState",
            ],
          },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$dedupeKey",
          state: { $first: "$resolvedState" },
          totalOrders: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$state",
          totalCustomers: { $sum: 1 },
          totalOrders: { $sum: "$totalOrders" },
        },
      },
      { $sort: { totalCustomers: -1 } },
      {
        $project: {
          _id: 0,
          state: "$_id",
          totalCustomers: 1,
          totalOrders: 1,
        },
      },
    ]);

    res.status(200).send({
      success: true,
      stats,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

orderRouter.get("/customer/unique", userAuth, async (req, res) => {
  try {
    const { search = "" } = req.query;

    const pipeline = [
      {
        $addFields: {
          resolvedState: {
            $ifNull: [
              { $trim: { input: { $ifNull: ["$customer.state", ""] } } },
              {
                $ifNull: [
                  {
                    $trim: {
                      input: {
                        $ifNull: [
                          { $arrayElemAt: ["$invoice.customerState", 0] },
                          "",
                        ],
                      },
                    },
                  },
                  "Unknown",
                ],
              },
            ],
          },
          cleanPhone: {
            $trim: { input: { $ifNull: ["$customer.phone", ""] } },
          },
        },
      },
      {
        $addFields: {
          resolvedState: {
            $cond: [
              { $eq: ["$resolvedState", ""] },
              "Unknown",
              "$resolvedState",
            ],
          },
          dedupeKey: {
            $cond: [
              {
                $and: [
                  { $ne: ["$cleanPhone", ""] },
                  { $ne: ["$cleanPhone", "0"] },
                ],
              },
              "$cleanPhone",
              { $concat: ["no-phone-", "$orderId"] },
            ],
          },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$dedupeKey",
          name: { $first: "$customer.name" },
          phone: { $first: "$cleanPhone" },
          state: { $first: "$resolvedState" },
          deliveryAddress: { $first: "$customer.deliveryAddress" },
          totalOrders: { $sum: 1 },
          orderIds: { $push: "$orderId" },
          lastOrderDate: { $first: "$createdAt" },
        },
      },
    ];

    // Search filter (name or phone) — must come after grouping
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { phone: { $regex: search, $options: "i" } },
          ],
        },
      });
    }

    pipeline.push(
      { $sort: { totalOrders: -1, lastOrderDate: -1 } },
      {
        $project: {
          _id: 0,
          name: 1,
          phone: 1,
          state: 1,
          deliveryAddress: 1,
          totalOrders: 1,
          orderIds: 1,
          lastOrderDate: 1,
        },
      },
    );

    const customers = await Order.aggregate(pipeline);

    res.status(200).send({
      success: true,
      totalUniqueCustomers: customers.length,
      totalOrders: customers.reduce((sum, c) => sum + c.totalOrders, 0),
      customers,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

// Get last used invoice number (max across all orders) + suggest next one
orderRouter.get("/invoice/last-number", userAuth, async (req, res) => {
  try {
    const result = await Order.aggregate([
      { $unwind: "$invoice" },
      { $match: { "invoice.invoiceNumber": { $ne: null } } },
      {
        $group: {
          _id: null,
          maxInvoiceNumber: { $max: "$invoice.invoiceNumber" },
        },
      },
    ]);

    const maxInvoiceNumber = result[0]?.maxInvoiceNumber || 0;

    res.status(200).send({
      success: true,
      lastInvoiceNumber: maxInvoiceNumber,
      nextInvoiceNumber: maxInvoiceNumber + 1,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

module.exports = orderRouter;