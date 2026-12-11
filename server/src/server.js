
require("dotenv").config();

const app = require("./app");
const { connectDB, closeDB } = require("./config/database");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    console.log("Polar secret loaded in server:", {
      exists: Boolean(process.env.POLAR_WEBHOOK_SECRET),
      length: process.env.POLAR_WEBHOOK_SECRET?.length || 0
    });

    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`Loyalty360 API running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    async function shutdown() {
      console.log("Shutting down Loyalty360 API...");

      server.close(async () => {
        await closeDB();
        console.log("MongoDB connection closed");
        process.exit(0);
      });
    }

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);

  } catch (error) {
    console.error("Failed to start Loyalty360 API:", error.message);
    await closeDB();
    process.exit(1);
  }
}

startServer();
