require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/db');
const Transaction = require('../src/models/Transaction');
const LoyaltyAccount = require('../src/models/LoyaltyAccount');

(async () => {
  await connectDB();
  const sums = await Transaction.aggregate([
    { $group: { _id: { b: '$businessId', c: '$customerId' }, ledger: { $sum: '$points' } } },
  ]);
  let bad = 0;
  for (const s of sums) {
    const acc = await LoyaltyAccount.findOne({ businessId: s._id.b, customerId: s._id.c });
    const balance = acc ? acc.points : 0;
    if (balance !== s.ledger) {
      bad++;
      console.log('MISMATCH', String(s._id.c), 'ledger =', s.ledger, 'balance =', balance);
    }
  }
  console.log(bad === 0 ? `OK: ${sums.length} accounts reconcile` : `${bad} mismatches`);
  await mongoose.disconnect();
})();
