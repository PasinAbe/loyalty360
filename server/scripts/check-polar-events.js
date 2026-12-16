
require("dotenv").config();

const mongoose = require("mongoose");
const WebhookEvent = require("../src/models/WebhookEvent");

async function checkPolarEvents() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB
    });

    const counts = await WebhookEvent.aggregate([
      { $match: { provider: "polar" } },
      { $group: { _id: "$type", count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    console.log("\nPOLAR EVENT COUNTS");
    console.table(counts.map(item => ({
      eventType: item._id,
      count: item.count
    })));

    const subscriptions = await WebhookEvent.find({
      provider: "polar",
      type: { $regex: /^subscription\./ }
    }).sort({ createdAt: -1 }).limit(20).lean();

    console.log("\nSUBSCRIPTION EVENTS");

    for (const event of subscriptions) {
      const data = event.payload?.data || {};

      console.log({
        eventType: event.type,
        subscriptionId: data.id,
        customerId: data.customer_id,
        productId: data.product_id,
        status: data.status
      });
    }

    const latest = await WebhookEvent.findOne({
      provider: "polar",
      type: "subscription.active"
    }).sort({ createdAt: -1 }).lean();

    console.log("\nFULL SUBSCRIPTION EVENT:");
    console.dir(latest?.payload, { depth: null });

  } catch (error) {
    console.error("Check failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkPolarEvents();
