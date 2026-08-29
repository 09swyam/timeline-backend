const express = require("express");
const userAuth = require("../middlewares/userAuth");
const Inventory = require("../models/inventory");
const Order = require("../models/order");

const inventoryRouter = express.Router();

// ==================== CREATE INVENTORY ITEM ====================

inventoryRouter.post("/inventory", userAuth, async (req, res) => {
  try {
    const { itemName, unit } = req.body;

    // Validation
    if (!itemName || !unit) {
      throw new Error("Item name and unit are required fields");
    }

    // Create new inventory item
    const inventory = new Inventory(req.body);

    // Save to database
    await inventory.save();

    res.send({
      message: "Inventory item created successfully",
      inventory: inventory,
    });
  } catch (err) {
    res.status(400).send({
      Error: err.message,
    });
  }
});


// ==================== GET ALL INVENTORY ITEMS ====================

inventoryRouter.get("/inventory", userAuth, async (req, res) => {
  try {
    const inventoryItems = await Inventory.find();

    res.send({
      inventoryItems: inventoryItems,
    });
  } catch (err) {
    res.status(400).send({
      Error: err.message,
    });
  }
});

inventoryRouter.get("/inventory/orders", userAuth, async (req, res) => {
  try {
    const { financialYear, search = "" } = req.query;

    const currentDate = new Date();

    // Financial year
    let startYear;

    if (financialYear) {
      startYear = Number(financialYear);
    } else {
      startYear =
        currentDate.getMonth() >= 3
          ? currentDate.getFullYear()
          : currentDate.getFullYear() - 1;
    }

    // 1 April -> 1 April next year
    const startDate = new Date(startYear, 3, 1);
    const endDate = new Date(startYear + 1, 3, 1);

    // Base filter
    const filter = {
      completed: true,

      // IMPORTANT:
      // Use Order createdAt because this is the date
      // already being used in your Inventory display.
      createdAt: {
        $gte: startDate,
        $lt: endDate,
      },
    };

    // Search
    if (search.trim()) {
      const searchRegex = {
        $regex: search.trim(),
        $options: "i",
      };

      filter.$or = [
        {
          "customer.name": searchRegex,
        },
        {
          orderId: searchRegex,
        },
        {
          "invoice.0.invoiceNumber": searchRegex,
        },
      ];
    }

    const orders = await Order.find(filter).sort({
      createdAt: -1,
    });

    res.status(200).send({
      success: true,
      financialYear: `${startYear}-${String(
        startYear + 1,
      ).slice(-2)}`,
      totalOrders: orders.length,
      orders,
    });
  } catch (err) {
    console.log(err);

    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

inventoryRouter.get(
  "/inventory/:inventoryId",
  userAuth,
  async (req, res) => {
    try {
      const { inventoryId } = req.params;

      const inventory = await Inventory.findById(inventoryId);

      if (!inventory) {
        throw new Error("Inventory item not found");
      }

      res.send({
        inventory: inventory,
      });
    } catch (err) {
      res.status(400).send({
        Error: err.message,
      });
    }
  }
);


// ==================== UPDATE INVENTORY ITEM ====================

inventoryRouter.patch(
  "/inventory/:inventoryId",
  userAuth,
  async (req, res) => {
    try {
      const { inventoryId } = req.params;

      // Check if inventory item exists
      const inventory = await Inventory.findById(inventoryId);

      if (!inventory) {
        throw new Error("Inventory item not found");
      }

      const data = req.body;

      // Fields that are allowed to be updated
      const allowedUpdates = [
        "itemName",
        "unit",
        "quantity",
      ];

      // Check whether all requested fields are allowed
      const isUpdateAllowed = Object.keys(data).every((key) =>
        allowedUpdates.includes(key)
      );

      if (!isUpdateAllowed) {
        throw new Error("Invalid Updates");
      }

      // Update inventory item
      const updatedInventory = await Inventory.findByIdAndUpdate(
        inventoryId,
        data,
        {
          new: true,
          runValidators: true,
        }
      );

      res.send({
        message: "Inventory item updated successfully",
        inventory: updatedInventory,
      });
    } catch (err) {
      res.status(400).send({
        Error: err.message,
      });
    }
  }
);

inventoryRouter.patch(
  "/inventory/:action/:inventoryId",
  userAuth,
  async (req, res) => {
    try {
      const { action, inventoryId } = req.params;
      const { quantity } = req.body;

      const allowedActions = ["Add", "Deduct"];

      if (!allowedActions.includes(action)) {
        return res.status(400).json({
          success: false,
          message: "Invalid Action",
        });
      }

      if (
        quantity === undefined ||
        typeof quantity !== "number" ||
        quantity <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Quantity must be a positive number",
        });
      }

      const inventory = await Inventory.findById(inventoryId);

      if (!inventory) {
        return res.status(404).json({
          success: false,
          message: "Inventory item not found",
        });
      }

      if (action === "Add") {
        inventory.quantity += quantity;
      }

      if (action === "Deduct") {
        if (quantity > inventory.quantity) {
          return res.status(400).json({
            success: false,
            message: "Insufficient inventory quantity",
          });
        }

        inventory.quantity -= quantity;
      }

      const updatedInventory = await inventory.save();

      return res.status(200).json({
        success: true,
        message: `Inventory ${action.toLowerCase()} successful`,
        inventory: updatedInventory,
      });

    } catch (err) {
      console.error("Inventory update error:", err);

      return res.status(500).json({
        success: false,
        message: err.message,
      });
    }
  }
);





module.exports = inventoryRouter;
