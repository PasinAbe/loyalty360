
const express = require("express");
const cors = require("cors");

const {
  handlePolarWebhook
} = require("./integrations/polar/polar.webhook");

const {
  verifyWebhook,
  updateWhatsAppStatuses
} = require("./integrations/whatsapp/whatsapp.webhook");

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Loyalty360 API is running"
  });
});

// Polar webhook
app.post(
  "/api/webhooks/polar",
  express.raw({ type: "application/json" }),
  handlePolarWebhook
);

// WhatsApp webhook verification
app.get("/api/webhooks/whatsapp", verifyWebhook);

// WhatsApp delivery status webhook
app.post(
  "/api/webhooks/whatsapp",
  express.raw({ type: "application/json" }),
  updateWhatsAppStatuses
);

app.use(express.json());

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

module.exports = app;
