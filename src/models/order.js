const mongoose = require("mongoose");

const stageSchema = new mongoose.Schema(
  {
    stageCode: {
      type: String,
      required: true,
    },

    stageName: {
      type: String,
      required: true,
    },

    estimatedDays: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed"],
      default: "Pending",
    },

    startDate: {
      type: Date,
      default: null,
    },

    completedDate: {
      type: Date,
      default: null,
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    _id: false,
  },
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: Number,
    },
    modeOfTransport: {
      type: String,
      trim: true,
    },
    vechicleNumber: {
      type: String,
      trim: true,
    },
    placeOfSupply: {
      type: String,
      trim: true,
    },
    customerState: {
      type: String,
      trim: true,
    },
    customerStateCode: {
      type: String,
      trim: true,
    },
    customerGSTIN: {
      type: String,
      trim: true,
    },
    goldWeight18K: {
      type: Number,
      default: 0,
    },
    goldWeight14K: {
      type: Number,
      default: 0,
    },
    labGrownDiamondWeight: {
      type: Number,
      default: 0,
    },
    naturalDiamondWeight: {
      type: Number,
      default: 0,
    },
    preciousStoneWeight: {
      type: Number,
      default: 0,
    },
    semiPreciousStoneWeight: {
      type: Number,
      default: 0,
    },
    pearlWeight: {
      type: Number,
      default: 0,
    },
    makingLabour: {
      type: Number,
      default: 0,
    },
    goldRate: {
      type: Number,
      default: 0,
    },
    hsnCode: {
      type: String,
      trim: true,
    },
    quantity: {
      type: Number,
      default: 1,
    },
    invoiceDate: {
      type: Date,
      default: null,
    },
    labGrownDiamondRate: {
      type: Number,
      default: 0,
    },
    naturalDiamondRate: {
      type: Number,
      default: 0,
    },
    preciousStoneRate: {
      type: Number,
      default: 0,
    },
    semiPreciousStoneRate: {
      type: Number,
      default: 0,
    },
    pearlRate: {
      type: Number,
      default: 0,
    },
    grossWeight: {
      type: Number,
      default: 0,
    }
  },
  {
    _id: false,
  },
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    orderSource: {
      type: String,
      required: true,
      enum: ["Shopify", "Offline"],
    },

    shopifyOrderId: {
      type: String,
      unique: true,
      sparse: true,
      required: function () {
        return this.orderSource === "Shopify";
      },
    },

    customer: {
      name: {
        type: String,
        required: true,
        trim: true,
      },

      phone: {
        type: String,
        required: true,
        trim: true,
      },

      alternatePhone: {
        type: String,
        trim: true,
      },

      panNumber: {
        type: String,
        trim: true,
        uppercase: true,
      },

      deliveryAddress: {
        type: String,
        required: true,
        trim: true,
      },
    },

    product: {
      productName: {
        type: String,
        required: true,
        trim: true,
      },

      length: {
        type: String,
        trim: true,
      },

      size: {
        type: String,
        trim: true,
      },

      goldType: {
        type: String,
        enum: ["14K", "18K"],
      },

      diamondType: {
        type: String,
        enum: ["Natural", "Lab"],
      },
    },

    assignedKarigar: {
      type: String,
      trim: true,
      default: null,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    advanceReceived: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Partial", "Paid"],
      default: "Pending",
    },

    expectedDeliveryDate: {
      type: Date,
      default: null,
    },

    actualDeliveryDate: {
      type: Date,
      default: null,
    },

    timeline: {
      type: [stageSchema],
      default: [],
    },

    invoice: {
      type: [invoiceSchema],
    },

    additionalNotes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
