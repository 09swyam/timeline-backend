const express = require("express");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const userAuth = require("../middlewares/userAuth");
const Order = require("../models/order");

const chitthiRouter = express.Router();

// ---------------------------------------------------------------------------
// Cloudinary + multer setup
// ---------------------------------------------------------------------------
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_IMAGES = 5;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: MAX_IMAGES }, // 10MB per file
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed."));
    }
    cb(null, true);
  },
});

// multer ke errors (file bahut badi, galat type) ko JSON me return karne ke liye
const handleUpload = (req, res, next) => {
  upload.array("images", MAX_IMAGES)(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Each image must be under 10MB."
          : err.code === "LIMIT_UNEXPECTED_FILE"
            ? `Maximum ${MAX_IMAGES} images allowed.`
            : err.message;
      return res.status(400).send({ success: false, message });
    }
    next();
  });
};

const uploadToCloudinary = (buffer, orderId) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `nyamah/chitthi/${orderId}`,
        // storage bachane ke liye resize + compress
        transformation: [
          { width: 1600, height: 1600, crop: "limit" },
          { quality: "auto", fetch_format: "auto" },
        ],
      },
      (err, result) => (err ? reject(err) : resolve(result)),
    );
    stream.end(buffer);
  });

// ---------------------------------------------------------------------------
// GET chitthi
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// PATCH chitthi (images yahan se update nahi hoti, sirf neeche ke routes se)
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// POST images (max 5 total per chitthi)
// ---------------------------------------------------------------------------
chitthiRouter.post(
  "/order/:orderId/chitthi/images",
  userAuth,
  handleUpload,
  async (req, res) => {
    try {
      const { orderId } = req.params;
      const order = await Order.findOne({ orderId });
      if (!order) throw new Error("Order not found.");

      if (!order.chitthi) order.chitthi = {};
      const existing = order.chitthi.images || [];
      const files = req.files || [];

      if (files.length === 0) throw new Error("No images uploaded.");
      if (existing.length + files.length > MAX_IMAGES) {
        throw new Error(
          `Maximum ${MAX_IMAGES} images allowed. Already ${existing.length} uploaded.`
        );
      }

      const uploaded = await Promise.all(
        files.map((f) => uploadToCloudinary(f.buffer, orderId))
      );

      order.chitthi.images = [
        ...existing.map((i) => ({ url: i.url, publicId: i.publicId })),
        ...uploaded.map((u) => ({ url: u.secure_url, publicId: u.public_id })),
      ];
      await order.save();

      res.status(200).send({
        success: true,
        message: "Images uploaded successfully.",
        images: order.chitthi.images,
      });
    } catch (err) {
      res.status(400).send({ success: false, message: err.message });
    }
  }
);

// ---------------------------------------------------------------------------
// DELETE one image (publicId me "/" hota hai, isliye query me aata hai)
// ---------------------------------------------------------------------------
chitthiRouter.delete(
  "/order/:orderId/chitthi/images",
  userAuth,
  async (req, res) => {
    try {
      const { orderId } = req.params;
      const { publicId } = req.query;
      if (!publicId) throw new Error("publicId is required.");

      const order = await Order.findOne({ orderId });
      if (!order || !order.chitthi) throw new Error("Chitthi not found.");

      const found = order.chitthi.images.find((i) => i.publicId === publicId);
      if (!found) throw new Error("Image not found.");

      await cloudinary.uploader.destroy(publicId);
      order.chitthi.images = order.chitthi.images.filter(
        (i) => i.publicId !== publicId
      );
      await order.save();

      res.status(200).send({
        success: true,
        images: order.chitthi.images,
      });
    } catch (err) {
      res.status(400).send({ success: false, message: err.message });
    }
  }
);

module.exports = chitthiRouter;