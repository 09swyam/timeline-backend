const express = require("express");
const userAuth = require("../middlewares/userAuth");
const Karigar = require("../models/karigar");
const Order = require("../models/order");

const karigarRouter = express.Router();

karigarRouter.post("/karigar", userAuth, async (req, res) => {
  try {
    const { karigarId, name, phone } = req.body;
    if (!karigarId || !name || !phone) {
      throw new Error("All are required fields");
    }
    const karigar = new Karigar(req.body);
    await karigar.save();
    res.send({ message: "Karigar created successfully", karigar: karigar });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

karigarRouter.get("/karigar", userAuth, async (req, res) => {
  try {
    const karigars = await Karigar.find();
    res.send({ karigars: karigars });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

karigarRouter.get("/karigar/:karigarId", userAuth, async (req, res) => {
  try {
    const { karigarId } = req.params;
    const karigar = await Karigar.findOne({ karigarId: karigarId });
    if (!karigar) {
      throw new Error("Karigar not found");
    }
    res.send({ karigar: karigar });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

karigarRouter.delete("/karigar/:karigarId", userAuth, async (req, res) => {
  try {
    const { karigarId } = req.params;
    const karigar = await Karigar.findOneAndUpdate(
      { karigarId },
      { isActive: false },
      {
        new: true,
        runValidators: true,
      },
    );
    if (!karigar) {
      throw new Error("Karigar not found");
    }
    res.send({
      message: "Karigar deleted successfully",
      karigar,
    });
  } catch (err) {
    res.status(400).send({
      Error: err.message,
    });
  }
});

karigarRouter.patch("/karigar/:karigarId", userAuth, async (req, res) => {
  try {
    const { karigarId } = req.params;
    const karigar = await Karigar.findOne({ karigarId: karigarId });
    if (!karigar) {
      throw new Error("Karigar not found");
    }
    const data = req.body;
    const allowedUpdates = ["name", "phone", "isActive"];
    const isUpdateAllowed = Object.keys(data).every((key) =>
      allowedUpdates.includes(key),
    );
    if (!isUpdateAllowed) {
      throw new Error("Invalid Updates");
    }
    const updatedKarigar = await Karigar.findOneAndUpdate({ karigarId }, data, {
      new: true,
      runValidators: true,
    });
    if (!updatedKarigar) {
      throw new Error("Karigar not found");
    }
    res.send({
      message: "Karigar updated successfully",
      karigar: updatedKarigar,
    });
  } catch (err) {
    res.status(400).send({ Error: err.message });
  }
});

// karigarRouter.get("/karigar/stats/inventory", userAuth, async (req, res) => {
//   try {
//     const orders = await Order.find(
//       {
//         completed: false,
//         assignedKarigar: { $exists: true, $ne: null, $ne: "" },
//       },
//       {
//         orderId: 1,
//         assignedKarigar: 1,
//         invoice: 1,
//       },
//     );

//     const karigars = await Karigar.find({}, { karigarId: 1, name: 1 });
//     const karigarNameMap = {};
//     karigars.forEach((k) => {
//       karigarNameMap[k.karigarId] = k.name;
//     });

//     const statsMap = new Map();

//     for (const order of orders) {
//       const kId = order.assignedKarigar;

//       if (!statsMap.has(kId)) {
//         statsMap.set(kId, {
//           karigarId: kId,
//           name: karigarNameMap[kId] || kId,
//           totalOrders: 0,
//           goldEquivalent995: 0, // grams, converted to 99.5 purity
//           naturalDiamondWeight: 0, // ct
//           labGrownDiamondWeight: 0, // ct
//           preciousStoneWeight: 0, // ct
//           semiPreciousStoneWeight: 0, // ct
//           pearlWeight: 0, // ct
//           orderIds: [],
//         });
//       }

//       const g = statsMap.get(kId);
//       g.totalOrders += 1;
//       g.orderIds.push(order.orderId);

//       const invoiceItems = order.invoice || [];

//       invoiceItems.forEach((inv) => {
//         const goldEq =
//           (Number(inv.goldWeight18K) || 0) * (76 / 99.5) +
//           (Number(inv.goldWeight14K) || 0) * (58.5 / 99.5) +
//           (Number(inv.goldWeight10K) || 0) * (41.7 / 99.5) +
//           (Number(inv.goldWeight9K) || 0) * (38 / 99.5);

//         g.goldEquivalent995 += goldEq;
//         g.naturalDiamondWeight += Number(inv.naturalDiamondWeight) || 0;
//         g.labGrownDiamondWeight += Number(inv.labGrownDiamondWeight) || 0;
//         g.preciousStoneWeight += Number(inv.preciousStoneWeight) || 0;
//         g.semiPreciousStoneWeight += Number(inv.semiPreciousStoneWeight) || 0;
//         g.pearlWeight += Number(inv.pearlWeight) || 0;
//       });
//     }

//     const stats = Array.from(statsMap.values());
//     stats.sort((a, b) => b.totalOrders - a.totalOrders);

//     res.status(200).send({
//       success: true,
//       totalKarigars: stats.length,
//       totalPendingOrders: orders.length,
//       stats,
//     });
//   } catch (err) {
//     res.status(400).send({
//       success: false,
//       message: err.message,
//     });
//   }
// });

// karigarRouter.get("/karigar/stats/inventory", userAuth, async (req, res) => {
//   try {
//     const CARAT_TO_GRAM = 0.2;
//     const GOLD_PURITY_FACTOR = {
//       "18K": 76 / 99.5,
//       "14K": 58.5 / 99.5,
//       "10K": 41.7 / 99.5,
//       "9K": 38 / 99.5,
//     };

//     const orders = await Order.find(
//       {
//         completed: false,
//         assignedKarigar: { $exists: true, $ne: null, $ne: "" },
//       },
//       {
//         orderId: 1,
//         assignedKarigar: 1,
//         "product.goldType": 1,
//         chitthi: 1,
//       },
//     );

//     const karigars = await Karigar.find({}, { karigarId: 1, name: 1 });
//     const karigarNameMap = {};
//     karigars.forEach((k) => {
//       karigarNameMap[k.karigarId] = k.name;
//     });

//     const statsMap = new Map();

//     for (const order of orders) {
//       const kId = order.assignedKarigar;

//       if (!statsMap.has(kId)) {
//         statsMap.set(kId, {
//           karigarId: kId,
//           name: karigarNameMap[kId] || kId,
//           totalOrders: 0,
//           ordersWithChitthi: 0,
//           goldEquivalent995: 0,
//           naturalDiamondWeight: 0,
//           labGrownDiamondWeight: 0,
//           preciousStoneWeight: 0,
//           semiPreciousStoneWeight: 0,
//           otherGemstoneWeight: 0,
//           pearlWeight: 0,
//           orderIds: [],
//         });
//       }

//       const g = statsMap.get(kId);
//       g.totalOrders += 1;
//       g.orderIds.push(order.orderId);

//       const chitthi = order.chitthi;
//       if (!chitthi) continue; // chitthi abhi tak banayi hi nahi — data available nahi

//       g.ordersWithChitthi += 1;

//       const karat = order.product?.goldType;
//       const grossWeight = Number(chitthi.grossWeight) || 0;

//       const naturalDia = Number(chitthi.naturalDiamondWeight) || 0;
//       const labDia = Number(chitthi.labGrownDiamondWeight) || 0;
//       const preciousSt = Number(chitthi.preciousStoneWeight) || 0;
//       const semiPreciousSt = Number(chitthi.semiPreciousStoneWeight) || 0;
//       const otherGem = Number(chitthi.gemStoneWeight) || 0;
//       const pearl = Number(chitthi.pearlWeight) || 0;

//       const totalGemWeightCt =
//         naturalDia + labDia + preciousSt + semiPreciousSt + otherGem + pearl;
//       const totalGemWeightGrams = totalGemWeightCt * CARAT_TO_GRAM;

//       const netGoldWeightGrams = Math.max(
//         grossWeight - totalGemWeightGrams,
//         0,
//       );

//       const purityFactor = GOLD_PURITY_FACTOR[karat] || 0;
//       const goldEq = netGoldWeightGrams * purityFactor;

//       g.goldEquivalent995 += goldEq;
//       g.naturalDiamondWeight += naturalDia;
//       g.labGrownDiamondWeight += labDia;
//       g.preciousStoneWeight += preciousSt;
//       g.semiPreciousStoneWeight += semiPreciousSt;
//       g.otherGemstoneWeight += otherGem;
//       g.pearlWeight += pearl;
//     }

//     const stats = Array.from(statsMap.values());
//     stats.sort((a, b) => b.totalOrders - a.totalOrders);

//     res.status(200).send({
//       success: true,
//       totalKarigars: stats.length,
//       totalPendingOrders: orders.length,
//       stats,
//     });
//   } catch (err) {
//     res.status(400).send({
//       success: false,
//       message: err.message,
//     });
//   }
// });

// karigarRouter.get("/karigar/stats/inventory", userAuth, async (req, res) => {
//   try {
//     const CARAT_TO_GRAM = 0.2;

//     const orders = await Order.find(
//       {
//         completed: false,
//         assignedKarigar: { $exists: true, $nin: [null, ""] },
//       },
//       {
//         orderId: 1,
//         assignedKarigar: 1,
//         chitthi: 1,
//       },
//     );

//     const karigars = await Karigar.find({}, { karigarId: 1, name: 1 });
//     const karigarNameMap = {};
//     karigars.forEach((k) => {
//       karigarNameMap[k.karigarId] = k.name;
//     });

//     const statsMap = new Map();

//     for (const order of orders) {
//       const kId = order.assignedKarigar;

//       if (!statsMap.has(kId)) {
//         statsMap.set(kId, {
//           karigarId: kId,
//           name: karigarNameMap[kId] || kId,
//           totalOrders: 0,
//           ordersWithChitthi: 0,
//           goldEquivalent995: 0,
//           naturalDiamondWeight: 0,
//           labGrownDiamondWeight: 0,
//           preciousStoneWeight: 0,
//           semiPreciousStoneWeight: 0,
//           otherGemstoneWeight: 0,
//           pearlWeight: 0,
//           orderIds: [],
//         });
//       }

//       const g = statsMap.get(kId);
//       g.totalOrders += 1;
//       g.orderIds.push(order.orderId);

//       const chitthi = order.chitthi;
//       if (!chitthi) continue; // chitthi abhi tak banayi hi nahi — data available nahi

//       g.ordersWithChitthi += 1;

//       const grossWeight = Number(chitthi.grossWeight) || 0;

//       const naturalDia = Number(chitthi.naturalDiamondWeight) || 0;
//       const labDia = Number(chitthi.labGrownDiamondWeight) || 0;
//       const preciousSt = Number(chitthi.preciousStoneWeight) || 0;
//       const semiPreciousSt = Number(chitthi.semiPreciousStoneWeight) || 0;
//       const otherGem = Number(chitthi.gemStoneWeight) || 0;
//       const pearl = Number(chitthi.pearlWeight) || 0;

//       const totalGemWeightCt =
//         naturalDia + labDia + preciousSt + semiPreciousSt + otherGem + pearl;
//       const totalGemWeightGrams = totalGemWeightCt * CARAT_TO_GRAM;

//       // grossWeight is already 99.5 fine gold — no purity conversion needed
//       const netGoldWeight = Math.max(grossWeight, 0);

//       g.goldEquivalent995 += netGoldWeight;
//       g.naturalDiamondWeight += naturalDia;
//       g.labGrownDiamondWeight += labDia;
//       g.preciousStoneWeight += preciousSt;
//       g.semiPreciousStoneWeight += semiPreciousSt;
//       g.otherGemstoneWeight += otherGem;
//       g.pearlWeight += pearl;
//     }

//     const stats = Array.from(statsMap.values());
//     stats.sort((a, b) => b.totalOrders - a.totalOrders);

//     res.status(200).send({
//       success: true,
//       totalKarigars: stats.length,
//       totalPendingOrders: orders.length,
//       stats,
//     });
//   } catch (err) {
//     res.status(400).send({
//       success: false,
//       message: err.message,
//     });
//   }
// });


karigarRouter.get("/karigar/stats/inventory", userAuth, async (req, res) => {
  try {
    const CARAT_TO_GRAM = 0.2;
    const GOLD_PURITY_FACTOR = {
      "18K": 76 / 99.5,
      "14K": 58.5 / 99.5,
      "10K": 41.7 / 99.5,
      "9K": 38 / 99.5,
    };

    // ---- Financial Year window nikaalo: 1 April se 31 March tak ----
    const now = new Date();
    let fyStartYear =
      now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;

    // Agar frontend se specific year query kiya ho (e.g. ?year=2024), use karo
    if (req.query.year) {
      const y = Number(req.query.year);
      if (!isNaN(y)) fyStartYear = y;
    }

    const fyStart = new Date(fyStartYear, 3, 1, 0, 0, 0, 0); // 1 April
    const fyEnd = new Date(fyStartYear + 1, 2, 31, 23, 59, 59, 999); // 31 March

    const orders = await Order.find(
      {
        assignedKarigar: { $exists: true, $ne: null, $ne: "" },
        createdAt: { $gte: fyStart, $lte: fyEnd },
      },
      {
        orderId: 1,
        assignedKarigar: 1,
        completed: 1,
        createdAt: 1,
        "product.goldType": 1,
        chitthi: 1,
      },
    );

    const karigars = await Karigar.find({}, { karigarId: 1, name: 1 });
    const karigarNameMap = {};
    karigars.forEach((k) => {
      karigarNameMap[k.karigarId] = k.name;
    });

    const statsMap = new Map();

    for (const order of orders) {
      const kId = order.assignedKarigar;

      if (!statsMap.has(kId)) {
        statsMap.set(kId, {
          karigarId: kId,
          name: karigarNameMap[kId] || kId,
          totalOrders: 0,
          completedOrders: 0,
          pendingOrders: 0,
          ordersWithChitthi: 0,
          goldEquivalent995: 0,
          naturalDiamondWeight: 0,
          labGrownDiamondWeight: 0,
          preciousStoneWeight: 0,
          semiPreciousStoneWeight: 0,
          otherGemstoneWeight: 0,
          pearlWeight: 0,
          orderIds: [],
        });
      }

      const g = statsMap.get(kId);
      g.totalOrders += 1;
      g.orderIds.push(order.orderId);

      if (order.completed) {
        g.completedOrders += 1;
      } else {
        g.pendingOrders += 1;
      }

      const chitthi = order.chitthi;
      if (!chitthi) continue; // chitthi abhi tak nahi bani — data available nahi

      g.ordersWithChitthi += 1;

      const karat = order.product?.goldType;
      const grossWeight = Number(chitthi.grossWeight) || 0;

      const naturalDia = Number(chitthi.naturalDiamondWeight) || 0;
      const labDia = Number(chitthi.labGrownDiamondWeight) || 0;
      const preciousSt = Number(chitthi.preciousStoneWeight) || 0;
      const semiPreciousSt = Number(chitthi.semiPreciousStoneWeight) || 0;
      const otherGem = Number(chitthi.gemStoneWeight) || 0;
      const pearl = Number(chitthi.pearlWeight) || 0;

      const totalGemWeightCt =
        naturalDia + labDia + preciousSt + semiPreciousSt + otherGem + pearl;
      const totalGemWeightGrams = totalGemWeightCt * CARAT_TO_GRAM;

      const netGoldWeightGrams = Math.max(
        grossWeight - totalGemWeightGrams,
        0,
      );

      const purityFactor = GOLD_PURITY_FACTOR[karat] || 0;
      const goldEq = netGoldWeightGrams * purityFactor;

      g.goldEquivalent995 += goldEq;
      g.naturalDiamondWeight += naturalDia;
      g.labGrownDiamondWeight += labDia;
      g.preciousStoneWeight += preciousSt;
      g.semiPreciousStoneWeight += semiPreciousSt;
      g.otherGemstoneWeight += otherGem;
      g.pearlWeight += pearl;
    }

    const stats = Array.from(statsMap.values());
    stats.sort((a, b) => b.totalOrders - a.totalOrders);

    res.status(200).send({
      success: true,
      financialYear: `${fyStartYear}-${fyStartYear + 1}`,
      fyStart,
      fyEnd,
      totalKarigars: stats.length,
      totalOrders: orders.length,
      stats,
    });
  } catch (err) {
    res.status(400).send({
      success: false,
      message: err.message,
    });
  }
});

module.exports = karigarRouter;
