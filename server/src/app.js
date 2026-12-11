
const express = require("express");
const cors = require("cors");
const { handlePolarWebhook } = require("./integrations/polar/polar.webhook");

const app = express();

// CORS configuration for the React frontend.
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
  })
);

// Health check endpoint.
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Loyalty360 API is running"
  });
});

// Polar webhook route.
// IMPORTANT: Register this before express.json()
// so the original request body is preserved for signature verification.
app.post(
  "/api/webhooks/polar",
  express.raw({ type: "application/json" }),
  handlePolarWebhook
);

// Parse JSON for normal API requests.
app.use(express.json());

// Basic 404 handler.
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

module.exports = app;
