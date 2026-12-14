
const crypto = require("crypto");
const MessageLog = require("../../models/MessageLog");

function verifyWebhook(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (
    mode === "subscribe" &&
    token === process.env.WHATSAPP_VERIFY_TOKEN &&
    challenge
  ) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
}

function verifySignature(req) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  const signature = req.get("x-hub-signature-256");

  if (!secret || !signature || !Buffer.isBuffer(req.body)) {
    return false;
  }

  const expected =
    "sha256=" +
    crypto.createHmac("sha256", secret)
      .update(req.body)
      .digest("hex");

  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  return (
    receivedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}

async function updateWhatsAppStatuses(req, res) {
  try {
    if (!verifySignature(req)) {
      return res.sendStatus(401);
    }

    const body = JSON.parse(req.body.toString("utf8"));

    if (body.object !== "whatsapp_business_account") {
      return res.sendStatus(400);
    }

    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        for (const item of change.value?.statuses || []) {
          if (!item.id) continue;

          const status = item.status;

          if (!["sent", "delivered", "read", "failed"].includes(status)) {
            continue;
          }

          const filter = {
            providerMessageId: item.id,
            channel: "whatsapp"
          };

          // Only allow valid forward status transitions.
          if (status === "sent") {
            filter.status = "queued";
          } else if (status === "delivered") {
            filter.status = { $in: ["queued", "sent"] };
          } else if (status === "read") {
            filter.status = { $in: ["queued", "sent", "delivered"] };
          } else if (status === "failed") {
            filter.status = { $in: ["queued", "sent"] };
          }

          const update = { status };

          if (status === "failed") {
            update.failureDetails = item.errors || [];
          }

          await MessageLog.findOneAndUpdate(
            filter,
            { $set: update }
          );
        }
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("WhatsApp webhook error:", error.message);
    return res.sendStatus(500);
  }
}

module.exports = {
  verifyWebhook,
  updateWhatsAppStatuses
};
