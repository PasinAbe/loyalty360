
const { MongoClient } = require("mongodb");

let client;
let database;

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB;

  if (!uri || !dbName) {
    throw new Error("MongoDB environment variables are missing");
  }

  client = new MongoClient(uri);

  await client.connect();

  database = client.db(dbName);

  // Ensure webhook events cannot be recorded twice.
  await database.collection("webhook_events").createIndex(
    { eventId: 1 },
    { unique: true }
  );

  console.log("MongoDB connected successfully");

  return database;
}

function getDB() {
  if (!database) {
    throw new Error("MongoDB is not connected");
  }

  return database;
}

async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    database = null;
  }
}

module.exports = {
  connectDB,
  getDB,
  closeDB
};
