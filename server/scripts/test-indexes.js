require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const Customer = require('../src/models/Customer');

(async () => {
  await connectDB();
  await Customer.syncIndexes(); // indexes Atlas එකේ හැදෙනවා

  const b = await Business.create({ name: 'Test Biz' });
  await Customer.create({ businessId: b._id, name: 'A', phone: '+94771234567' });

  try {
    await Customer.create({ businessId: b._id, name: 'B', phone: '+94771234567' });
    console.log('FAIL: duplicate allowed');
  } catch (e) {
    console.log('OK: duplicate blocked, code =', e.code); // 11000
  }

  // පිරිසිදු කරන්න
  await Customer.deleteMany({ businessId: b._id });
  await Business.deleteOne({ _id: b._id });
  await mongoose.disconnect();
})();
