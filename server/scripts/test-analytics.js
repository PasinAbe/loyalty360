require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const { getDashboard, adminOverview } = require('../src/services/analytics');

(async () => {
  await connectDB();
  for (const name of ['ABC Supermarket', 'Royal Restaurant']) {
    const b = await Business.findOne({ name });
    const d = await getDashboard(String(b._id));   // string දැම්මත් වැඩ කරන්න ඕනේ
    console.log(name, d.summary);
    console.log(' days:', d.sales.length, ' top:', d.topCustomers.map((c) => c.name));
  }
  console.log(JSON.stringify(await adminOverview(), null, 2));
  await mongoose.disconnect();
})();
