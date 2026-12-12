
const { webhooks } = require("@polar-sh/sdk/2026-10");
const WebhookEvent = require("../../models/WebhookEvent");

async function handlePolarWebhook(req, res) {
  const webhookSecret = process.env.POLAR_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("POLAR_WEBHOOK_SECRET is missing");
    return res.status(500).json({
      error: "Webhook configuration missing"
    });
  }

  try {
    const headers = {
      "webhook-id": req.header("webhook-id") || "",
      "webhook-timestamp": req.header("webhook-timestamp") || "",
      "webhook-signature": req.header("webhook-signature") || ""
    };

    const event = await webhooks.validateEvent(
      req.body,
      headers,
      webhookSecret
    );

    console.log("Verified Polar event:", event.type);

    try {
      await WebhookEvent.create({
        provider: "polar",
        eventId: headers["webhook-id"],
        type: event.type,
        payload: event
      });
    } catch (dbError) {
      if (dbError.code === 11000) {
        console.log("Duplicate Polar event:", headers["webhook-id"]);

        return res.status(200).json({
          received: true,
          duplicate: true
        });
      }

      throw dbError;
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

module.exports = { handlePolarWebhook };
