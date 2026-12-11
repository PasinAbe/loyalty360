require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Business = require('../src/models/Business');
const Customer = require('../src/models/Customer');
const Reward = require('../src/models/Reward');
const LoyaltyAccount = require('../src/models/LoyaltyAccount');
const Transaction = require('../src/models/Transaction');

function report(label, exp) {
  const s = JSON.stringify(exp);
  const index = (s.match(/"indexName":"([^"]+)"/) || [])[1] || '-';
  const examined = (s.match(/"totalDocsExamined":(\d+)/) || [])[1];
  const returned = (s.match(/"nReturned":(\d+)/) || [])[1];
  console.log(
    s.includes('COLLSCAN') ? 'COLLSCAN' : s.includes('IXSCAN') ? 'IXSCAN ' : 'OTHER  ',
    '|', label, '| index:', index, '| examined:', examined, '| returned:', returned
  );
}

(async () => {
  await connectDB();
  const b = await Business.findOne({ name: 'ABC Supermarket' });
  const businessId = b._id;
  const c = await Customer.findOne({ businessId });
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  report('customer by phone',
    await Customer.find({ businessId, phone: c.phone }).explain('executionStats'));

  report('customer name search',
    await Customer.find({ businessId, name: /^Nim/ }).explain('executionStats'));

  report('customer history (20)',
    await Transaction.find({ businessId, customerId: c._id }).sort({ createdAt: -1 }).limit(20).explain('executionStats'));

  report('account by customer',
    await LoyaltyAccount.find({ businessId, customerId: c._id }).explain('executionStats'));

  report('active rewards',
    await Reward.find({ businessId, active: true }).sort({ pointsCost: 1 }).explain('executionStats'));

  report('sales by day ($match)',
    await Transaction.aggregate([
      { $match: { businessId, type: 'earn', createdAt: { $gte: since } } },
    ]).explain('executionStats'));

  report('idempotency lookup',
    await Transaction.find({ businessId, idempotencyKey: 'x' }).explain('executionStats'));

  await mongoose.disconnect();
})();
