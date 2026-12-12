// Creates the two demo tenants and one user per role. Safe to re-run: it wipes these collections first.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Business from '../src/models/Business.js';
import User from '../src/models/User.js';
import Customer from '../src/models/Customer.js';

const PASSWORD = 'Passw0rd!'; // demo only

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([Business.deleteMany({}), User.deleteMany({}), Customer.deleteMany({})]);

  await Business.insertMany([
    { businessId: 'biz_abc', name: 'ABC Supermarket' },
    { businessId: 'biz_royal', name: 'Royal Restaurant' },
  ]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  await User.insertMany([
    { name: 'Platform Admin', email: 'admin@loyalty360.test', passwordHash, role: 'admin', businessId: null },
    { name: 'ABC Owner', email: 'owner@abc.test', passwordHash, role: 'owner', businessId: 'biz_abc' },
    { name: 'ABC Cashier', email: 'cashier@abc.test', passwordHash, role: 'cashier', businessId: 'biz_abc' },
    { name: 'Royal Owner', email: 'owner@royal.test', passwordHash, role: 'owner', businessId: 'biz_royal' },
    { name: 'Royal Cashier', email: 'cashier@royal.test', passwordHash, role: 'cashier', businessId: 'biz_royal' },
  ]);

  await Customer.insertMany([
    { businessId: 'biz_abc', name: 'Nimal Perera', phone: '+94770000001', messagingConsent: true },
    { businessId: 'biz_abc', name: 'Kamani Silva', phone: '+94770000002' },
    { businessId: 'biz_royal', name: 'Sunil Fernando', phone: '+94770000003', messagingConsent: true },
  ]);

  console.log(`Seeded. All demo users use password: ${PASSWORD}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
