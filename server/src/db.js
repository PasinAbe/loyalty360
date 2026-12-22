
const mongoose = require('mongoose');

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB
  });

  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
