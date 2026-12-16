
const { webhooks } = require("@polar-sh/sdk/2026-10");
const WebhookEvent = require("../../models/WebhookEvent");
const Business = require("../../models/Business");

const SUBSCRIPTION_EVENTS = [
  "subscription.created",
  "subscription.updated",
  "subscription.active",
  "subscription.canceled",
  "subscription.revoked"
];

async function processSubscriptionEvent(event) {
  const data = event.data || {};
  const businessId = data.metadata?.businessId;
  const subscriptionId = data.id;

  if (!businessId || !subscriptionId) {
    console.warn(
      "Polar subscription not linked: businessId metadata missing."
    );
    return;
  }

  // Handle scheduled cancellation.
  // Keep Premium active until the actual subscription end date.
  if (
    (event.type === "subscription.canceled" ||
      event.type === "subscription.updated") &&
    data.status === "active" &&
    data.cancel_at_period_end === true
  ) {
    const result = await Business.findOneAndUpdate(
      {
        _id: businessId,
        polarSubscriptionId: subscriptionId
      },
      {
        $set: {
          plan: "paid"
        }
      },
      { new: true }
    );

    if (!result) {
      console.warn(
        "Scheduled cancellation ignored: subscription does not match business."
      );
    }

    return;
  }

  // Handle actual cancellation or revocation.
  if (
    event.type === "subscription.canceled" ||
    event.type === "subscription.revoked"
  ) {
    const result = await Business.findOneAndUpdate(
      {
        _id: businessId,
        polarSubscriptionId: subscriptionId
      },
      {
        $set: {
          plan: "free",
          polarSubscriptionId: null
        }
      },
      { new: true }
    );

    if (!result) {
      console.warn(
        "Cancellation ignored: subscription does not match business."
      );
    }

    return;
  }

  // Activate Premium only when Polar confirms active status.
  const isActive = data.status === "active";

  const result = await Business.findOneAndUpdate(
    {
      _id: businessId,
      $or: [
        { polarSubscriptionId: subscriptionId },
        { polarSubscriptionId: null },
        { polarSubscriptionId: { $exists: false } }
      ]
    },
    {
      $set: {
        polarSubscriptionId: subscriptionId,
        plan: isActive ? "paid" : "free"
      }
    },
    { new: true }
  );

  if (!result) {
    console.warn(
      "Polar subscription could not be linked to business."
    );
  }
}

async function handlePolarWebhook(req, res) {
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return res.status(500).json({
      error: "Webhook configuration missing"
    });
  }

  let eventId;

  try {
    const headers = {
      "webhook-id": req.header("webhook-id") || "",
      "webhook-timestamp": req.header("webhook-timestamp") || "",
      "webhook-signature": req.header("webhook-signature") || ""
    };

    eventId = headers["webhook-id"];

    const event = await webhooks.validateEvent(
      req.body,
      headers,
      webhookSecret
    );

    let savedEvent;

    try {
      savedEvent = await WebhookEvent.create({
        provider: "polar",
        eventId,
        type: event.type,
        payload: event,
        status: "received"
      });
    } catch (dbError) {
      if (dbError.code !== 11000) {
        throw dbError;
      }

      savedEvent = await WebhookEvent.findOne({
        provider: "polar",
        eventId
      });

      if (savedEvent?.status === "processed") {
        return res.status(200).json({
          received: true,
          duplicate: true
        });
      }

      if (!savedEvent) {
        throw dbError;
      }
    }

    try {
      if (SUBSCRIPTION_EVENTS.includes(event.type)) {
        await processSubscriptionEvent(event);
      }

      await WebhookEvent.findByIdAndUpdate(savedEvent._id, {
        $set: {
          status: "processed",
          processedAt: new Date(),
          error: null
        }
      });

    } catch (processingError) {
      await WebhookEvent.findByIdAndUpdate(savedEvent._id, {
        $set: {
          status: "failed",
          error: processingError.message
        }
      });

      throw processingError;
    }

    return res.status(200).json({
      received: true,
      event: event.type
    });

  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      return res.status(403).json({
        error: "Invalid webhook signature"
      });
    }

    if (error instanceof webhooks.PolarWebhookError) {
      return res.status(400).json({
        error: "Invalid webhook payload"
      });
    }

    console.error("Polar webhook error:", error);

    return res.status(500).json({
      error: "Webhook processing failed"
    });
  }
}

module.exports = {
  handlePolarWebhook,
  processSubscriptionEvent
};
