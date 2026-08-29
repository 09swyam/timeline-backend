const express = require("express");
const Order = require("../models/order");
const Karigar = require("../models/karigar");
const defaultTimeline = require("../utils/defaultTimeline");
const userAuth = require("../middlewares/userAuth");

const orderRouter = express.Router();

// orderRouter.post("/order/offline", userAuth, async (req, res) => {
//   try {
//     const {
//       customer,
//       product,
//       assignedKarigar,
//       totalAmount,
//       advanceReceived,
//       expectedDeliveryDate,
//       additionalNotes,
//     } = req.body;

//     if (!customer || !product) {
//       throw new Error("Customer and product details are required.");
//     }

//     if (!customer.name || !customer.phone || !customer.deliveryAddress) {
//       throw new Error("Customer details are incomplete.");
//     }

//     if (!product.productName) {
//       throw new Error("Product name is required.");
//     }

//     // if (totalAmount === undefined || totalAmount <= 0) {
//     //   throw new Error("Total amount must be greater than 0.");
//     // }

//     if (advanceReceived !== undefined && advanceReceived < 0) {
//       throw new Error("Advance amount cannot be negative.");
//     }

//     if (
//       advanceReceived !== undefined &&
//       advanceReceived > totalAmount
//     ) {
//       throw new Error(
//         "Advance amount cannot be greater than total amount."
//       );
//     }

//     if (assignedKarigar) {
//       const karigar = await Karigar.findOne({
//         karigarId: assignedKarigar,
//         isActive: true,
//       });

//       if (!karigar) {
//         throw new Error("Assigned karigar not found.");
//       }
//     }

//     const orderId = `ORD${Date.now()}`;

//     const timeline = defaultTimeline.map((stage) => ({
//       ...stage,
//       status: "Pending",
//       startDate: null,
//       completedDate: null,
//       remarks: "",
//     }));

//     const order = new Order({
//       orderId,
//       orderSource: "Offline",
//       customer,
//       product,
//       assignedKarigar,
//       totalAmount,
//       advanceReceived,
//       expectedDeliveryDate,
//       additionalNotes,
//       timeline,
//     });

//     await order.save();

//     res.status(201).send({
//       success: true,
//       message: "Offline order created successfully.",
//       order,
//     });
//   } catch (err) {
//     res.status(400).send({
//       success: false,
//       message: err.message,
//     });
//   }
// });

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
      misslaneous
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
      invoice, // 👈 ye missing tha
      timeline,
      misslaneous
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
      "challanDate"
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
      data.totalAmount !== undefined
        ? data.totalAmount
        : order.totalAmount;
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
      throw new Error(
        "Advance amount cannot be greater than total amount."
      );
    }
    Object.assign(order, data);
    await order.save();
    res.status(200).send({
      success: true,
      message: "Order updated successfully.",
      order,
    });
  } catch (err) {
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
        allowedUpdates.includes(field)
      );
      if (!isUpdateAllowed) {
        throw new Error("Invalid update fields.");
      }
      const order = await Order.findOne({ orderId });
      if (!order) {
        throw new Error("Order not found.");
      }
      const stage = order.timeline.find(
        (stage) => stage.stageCode === stageCode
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
          throw new Error(
            "Completed date cannot be before start date."
          );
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
  }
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

    // timeFilter === "all"
    // No createdAt filter applied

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

    const order = await Order.findOneAndDelete({ orderId });

    if (!order) {
      return res.status(404).send({
        success: false,
        message: "Order not found.",
      });
    }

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

module.exports = orderRouter;