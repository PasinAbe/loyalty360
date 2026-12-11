require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');

const models = [
  require('../src/models/Business'),
  require('../src/models/User'),
  require('../src/models/Customer'),
  require('../src/models/LoyaltyRule'),
  require('../src/models/LoyaltyAccount'),
  require('../src/models/Reward'),
  require('../src/models/Transaction'),
  require('../src/models/WebhookEvent'),
  require('../src/models/MessageLog'),
];

(async () => {
  await connectDB();
  for (const m of models) {
    await m.syncIndexes();
    const idx = await m.collection.indexes();
    console.log(m.modelName, '->', idx.map((i) => i.name).join(', '));
  }
  await mongoose.disconnect();
})();
