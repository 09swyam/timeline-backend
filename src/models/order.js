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
    goldWeight10K: {
      type: Number,
      default: 0,
    },
    goldWeight9K: {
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
    },
    billRate: {
      type: Number,
      default: 0,
    },
    billAfterTaxRate: {
      type: Number,
      default: 0,
    },
    labourRate: {
      type: Number,
      default: 0,
    },
    netGoldWt: {
      type: Number,
      default: 0,
    },
    element: {
      type: String,
    },
  },
  {
    _id: false,
  },
);

const chitthiSchema = new mongoose.Schema({
  orderDate: {
    type: Date,
    default: null,
  },
  deliveryDate: {
    type: Date,
    default: null,
  },
  quantity: {
    type: Number,
    default: 1,
  },
  grossWeight: {
    type: Number,
    default: 0,
  },
  closure: {
    type: String,
    trim: true,
  },
  remarks: {
    type: String,
    trim: true,
  },
  naturalDiamondWeight: {
    type: Number,
    default: 0,
  },
  labGrownDiamondWeight: {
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
  gemStoneWeight: {
    type: Number,
    default: 0,
  },
  pearlWeight: {
    type: Number,
    default: 0,
  },
});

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
        trim: true,
        required: true,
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

      state: {
        type: String,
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
        enum: ["14K", "18K", "9K", "10K", ""],
      },

      diamondType: {
        type: String,
        enum: ["Natural", "Lab", ""],
      },

      goldColour: {
        type: String,
        enum: ["Yellow", "White", "RoseGold", ""],
      },

      gemStoneType: {
        type: String,
        enum: ["Lab", "Natural", ""],
      },

      description: {
        type: String,
        enum: [
          // Diamond
          "CUT & POLISHED DIAMOND",
          "CUT & POLISHED LAB GROWN DIAMOND",
          "ROUGH DIAMOND (UNWORKED OR SIMPLY SAWN INDUSTRIAL DIAMOND)",
          "NON INDUSTRIAL ROUGH DIAMOND",
          "LAB GROWN ROUGH DIAMOND",
          "Synthetic Cut & Polished Stone",

          // Silver
          "JEWELLERY WITH FILIGREE WORK",
          "PLAIN SILVER JEWELLERY",
          "SILVER JEWELLERY STUDDED WITH PEARL",
          "SILVER JEWELLERY STUDDED WITH NATURAL DIAMOND",
          "SILVER JEWELLERY STUDDED WITH LAB GROWN DIAMOND",
          "SILVER JEWELLERY PARTS",

          // Gold
          "PLAIN GOLD JEWELLERY",
          "GOLD JEWELLERY STUDDED WITH NATURAL DIAMOND",
          "GOLD JEWELLERY STUDDED WITH PEARLS",
          "GOLD JEWELLERY STUDDED WITH LAB GROWN DIAMOND",
          "GOLD JEWELLERY STUDDED WITH PRECIOUS AND SEMI PRECIOUS STONES",
          "OTHERS",

          // Platinum
          "PLATINUM JEWELLERY PLAIN",
          "PLATINUM JEWELLERY STUDDED WITH PEARLS",
          "PLATINUM JEWELLERY STUDDED WITH NATURAL DIAMOND",
          "PLATINUM JEWELLERY STUDDED WITH LAB GROWN DIAMOND",
          "PARTS",
          "TANZANITE",
          "RUBY",
          "SAPPHIRE",
          "EMERALDS",
          "SEMI PRECIOUS STONES",
          "LABOUR",
          "IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)",
          "",
        ],
      },
    },

    assignedKarigar: {
      type: String,
      trim: true,
      default: null,
    },

    totalAmount: {
      type: Number,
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

    dueDate: {
      type: Date,
      default: function () {
        const due = new Date();
        due.setDate(due.getDate() + 13);
        return due;
      },
    },

    remindersSent: {
      sevenDay: { type: Boolean, default: false },
      threeDay: { type: Boolean, default: false },
      dueDay: { type: Boolean, default: false },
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

    completed: {
      type: Boolean,
      default: false,
    },

    labourBill: {
      type: String,
    },

    labourStatus: {
      type: String,
    },

    misslaneous: {
      type: Boolean,
      default: false,
    },

    labourCharged: {
      type: Number,
    },
    challanNo: {
      type: String,
      trim: true,
    },
    chitthi: {
      type: chitthiSchema,
    },
  },
  {
    timestamps: true,
  },
);

orderSchema.index({ "customer.phone": 1 });

// orderSchema.pre("save", function (next) {
//   if (this.isNew && !this.dueDate) {
//     const due = new Date();
//     due.setDate(due.getDate() + 13);
//     this.dueDate = due;
//   }
//   next();
// });

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;
