const cron = require("node-cron");
const Order = require("../models/order.js");
const Notification = require("../models/notification.js");

// har roz subah 9 baje chalega
cron.schedule("0 9 * * *", async () => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.setHours(0, 0, 0, 0));

    const pendingOrders = await Order.find({
      completed: false,
      dueDate: { $exists: true, $ne: null },
    });

    for (const order of pendingOrders) {
      const dueDate = new Date(order.dueDate);
      const diffDays = Math.round(
        (dueDate - startOfToday) / (1000 * 60 * 60 * 24),
      );

      let type = null;
      let message = null;

      if (diffDays === 7 && !order.remindersSent?.sevenDay) {
        type = "sevenDay";
        message = `Order ${order.orderId} of ${order.customer?.name}: 7 days left to complete`;
      } else if (diffDays === 3 && !order.remindersSent?.threeDay) {
        type = "threeDay";
        message = `Order ${order.orderId} of ${order.customer?.name}: 3 days left to complete`;
      } else if (diffDays === 0 && !order.remindersSent?.dueDay) {
        type = "dueDay";
        message = `Order ${order.orderId}: today is the due date`;
      }

      if (type) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // notification 1 week tak rahegi

        await Notification.create({
          orderId: order.orderId,
          message,
          type,
          expiresAt,
        });

        order.remindersSent[type] = true;
        await order.save();
      }
    }
  } catch (err) {
    console.error("Reminder cron failed:", err);
  }
});