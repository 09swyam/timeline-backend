const express = require("express");
const userAuth = require("../middlewares/userAuth");
const Inventory = require("../models/inventory");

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


module.exports = inventoryRouter;
