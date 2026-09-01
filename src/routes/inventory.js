const express = require("express");
const userAuth = require("../middlewares/userAuth");
const Inventory = require("../models/inventory");
const Order = require("../models/order");

const inventoryRouter = express.Router();

// ==================== CREATE INVENTORY ITEM ====================

inventoryRouter.post("/inventory", userAuth, async (req, res) => {
  try {
    const { itemName, unit } = req.body;

    if (!itemName || !unit) {
      return res.status(400).send({
        error: "Item name and unit are required fields",
      });
    }

    const existingItem = await Inventory.findOne({
      itemName: itemName.trim(),
    });

    if (existingItem) {
      return res.status(400).send({
        error: "Inventory item already exists",
      });
    }

    const inventory = new Inventory({
      itemName: itemName.trim(),
      unit: unit.trim(),
      purchaseDetails: [],
    });

    await inventory.save();

    res.status(201).send({
      message: "Inventory item created successfully",
      inventory,
    });
  } catch (err) {
    res.status(500).send({
      error: err.message,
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

inventoryRouter.delete(
  "/inventory/:inventoryId",
  userAuth,
  async (req, res) => {
    try {
      const { inventoryId } = req.params;

      const inventory = await Inventory.findByIdAndDelete(
        inventoryId
      );

      if (!inventory) {
        throw new Error("Inventory item not found");
      }

      res.status(200).send({
        message: "Inventory item deleted successfully",
        inventory,
      });
    } catch (err) {
      console.log(err);

      res.status(400).send({
        error: err.message,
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



inventoryRouter.post(
  "/inventory/:inventoryId/purchase",
  userAuth,
  async (req, res) => {
    try {
      const { inventoryId } = req.params;
      const { date, quantity, rate } = req.body;

      // Validation
      if (!quantity || Number(quantity) <= 0) {
        throw new Error("Valid quantity is required");
      }

      if (rate === undefined || Number(rate) < 0) {
        throw new Error("Valid rate is required");
      }

      const inventory = await Inventory.findById(inventoryId);

      if (!inventory) {
        throw new Error("Inventory item not found");
      }

      // Add purchase entry
      inventory.purchaseDetails.push({
        date: date ? new Date(date) : new Date(),
        quantity: Number(quantity),
        rate: Number(rate),
      });

      await inventory.save();

      res.status(201).send({
        message: "Purchase entry added successfully",
        inventory,
      });
    } catch (err) {
      console.log(err);

      res.status(400).send({
        error: err.message,
      });
    }
  }
);

inventoryRouter.delete(
  "/inventory/:inventoryId/purchase/:purchaseId",
  userAuth,
  async (req, res) => {
    try {
      const { inventoryId, purchaseId } = req.params;

      const inventory = await Inventory.findById(inventoryId);

      if (!inventory) {
        throw new Error("Inventory item not found");
      }

      const purchase = inventory.purchaseDetails.id(purchaseId);

      if (!purchase) {
        throw new Error("Purchase entry not found");
      }

      // Delete purchase entry
      purchase.deleteOne();

      await inventory.save();

      res.status(200).send({
        message: "Purchase entry deleted successfully",
        inventory,
      });
    } catch (err) {
      console.log(err);

      res.status(400).send({
        error: err.message,
      });
    }
  }
);





module.exports = inventoryRouter;
