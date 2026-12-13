// Fake backend so the UI works before the real API is ready.
// Enabled by VITE_USE_MOCK=true. Mirrors the contract in docs/API_CONTRACT.md.
const delay = (v, ms = 250) => new Promise((r) => setTimeout(() => r(v), ms));

const businesses = {
  biz_abc: { id: "biz_abc", name: "ABC Supermarket", rules: { purchaseUnit: 100, pointsPerUnit: 1 }, plan: "premium", active: true },
  biz_royal: { id: "biz_royal", name: "Royal Restaurant", rules: { purchaseUnit: 100, pointsPerUnit: 2 }, plan: "free", active: true },
};

const users = {
  "admin@loyalty360.lk": { role: "admin", name: "Platform Admin" },
  "owner@abc.lk": { role: "owner", name: "ABC Owner", businessId: "biz_abc" },
  "cashier@abc.lk": { role: "cashier", name: "ABC Cashier", businessId: "biz_abc" },
  "owner@royal.lk": { role: "owner", name: "Royal Owner", businessId: "biz_royal" },
  "cashier@royal.lk": { role: "cashier", name: "Royal Cashier", businessId: "biz_royal" },
  "customer@demo.lk": { role: "customer", name: "Nimal Perera" },
};

let customers = [
  { id: "c1", businessId: "biz_abc", name: "Nimal Perera", phone: "+94770000001", points: 120, consent: { whatsapp: true } },
  { id: "c2", businessId: "biz_abc", name: "Kamala Silva", phone: "+94770000002", points: 40, consent: { whatsapp: false } },
  { id: "c3", businessId: "biz_royal", name: "Sunil Fernando", phone: "+94770000003", points: 300, consent: { whatsapp: true } },
];
const rewards = [
  { id: "r1", businessId: "biz_abc", name: "Free coffee", requiredPoints: 100, status: "active" },
  { id: "r2", businessId: "biz_abc", name: "Rs. 250 discount", requiredPoints: 250, status: "active" },
  { id: "r3", businessId: "biz_royal", name: "Free lunch", requiredPoints: 500, status: "active" },
];
const seenRequests = new Map();

const biz = (u) => businesses[u.businessId];

// ---- D: owner + admin screens (rules, rewards, analytics, subscription, tenants) ----
const issued = [100, 130, 80, 150, 170, 220, 140, 120, 90, 160, 140, 210, 260, 190];
const used = [0, 50, 50, 0, 100, 200, 50, 50, 0, 50, 200, 100, 250, 50];
const day = (i) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date(Date.now() - (13 - i) * 86400000));
const sum = (l) => l.reduce((a, b) => a + b, 0);

export const mockApi = {
  async login({ email, password }) {
    const u = users[email];
    if (!u || password !== "password") throw Object.assign(new Error("Invalid email or password"), { status: 401 });
    return delay({ token: "mock." + btoa(email), user: { email, ...u } });
  },
  async me(user) {
    const b = user.businessId ? biz(user) : null;
    // rules.active lets the POS warn when the owner switched the rule off
    return delay({ ...user, business: b ? { ...b, rules: { ...b.rules, active: b.ruleActive !== false } } : null });
  },
  async searchCustomers(user, q) {
    const s = (q || "").toLowerCase();
    return delay(customers.filter((c) => c.businessId === user.businessId && (c.name.toLowerCase().includes(s) || c.phone.includes(s))));
  },
  async createCustomer(user, body) {
    if (customers.some((c) => c.businessId === user.businessId && c.phone === body.phone))
      throw Object.assign(new Error("A customer with this phone already exists"), { status: 409 });
    const c = { id: "c" + (customers.length + 1), businessId: user.businessId, points: 0, ...body };
    customers.push(c);
    return delay(c);
  },
  async recordPurchase(user, { customerId, purchaseAmount, requestId }) {
    if (seenRequests.has(requestId)) return delay({ ...seenRequests.get(requestId), duplicate: true });
    if (!(purchaseAmount > 0)) throw Object.assign(new Error("Purchase amount must be greater than zero"), { status: 400 });
    const c = customers.find((x) => x.id === customerId && x.businessId === user.businessId);
    if (!c) throw Object.assign(new Error("Customer not found"), { status: 404 });
    const { purchaseUnit, pointsPerUnit } = biz(user).rules;
    const pointsEarned = Math.floor(purchaseAmount / purchaseUnit) * pointsPerUnit;
    c.points += pointsEarned;
    const res = { pointsEarned, balance: c.points, customerId, purchaseAmount, requestId };
    seenRequests.set(requestId, res);
    return delay(res);
  },
  async listRewards(user) { return delay(rewards.filter((r) => r.businessId === user.businessId && r.status === "active")); },
  async redeem(user, { customerId, rewardId, requestId }) {
    const c = customers.find((x) => x.id === customerId && x.businessId === user.businessId);
    const r = rewards.find((x) => x.id === rewardId && x.businessId === user.businessId);
    if (!c || !r) throw Object.assign(new Error("Not found"), { status: 404 });
    if (r.status !== "active") throw Object.assign(new Error("Reward is inactive"), { status: 400 });
    if (c.points < r.requiredPoints) throw Object.assign(new Error("Insufficient points"), { status: 400 });
    c.points -= r.requiredPoints;
    return delay({ balance: c.points, pointsUsed: r.requiredPoints, rewardName: r.name, requestId });
  },
  async myAccounts() {
    return delay([{ businessId: "biz_abc", businessName: "ABC Supermarket", points: 120 }, { businessId: "biz_royal", businessName: "Royal Restaurant", points: 300 }]);
  },
  async myRewards() {
    return delay(rewards.filter((r) => r.status === "active").map((r) => ({ ...r, businessName: businesses[r.businessId].name })));
  },
  async myHistory() {
    return delay([
      { type: "purchase", businessName: "ABC Supermarket", amount: 5000, points: 50, createdAt: "2026-12-09T10:00:00Z" },
      { type: "redemption", businessName: "ABC Supermarket", rewardName: "Free coffee", points: -100, createdAt: "2026-12-10T12:30:00Z" },
    ]);
  },

  // Loyalty rule. Backend format: spendPerPoint in cents (10000 = Rs. 100 per point).
  async getRules(user) {
    const r = biz(user).rules;
    return delay({ spendPerPoint: Math.round((r.purchaseUnit / r.pointsPerUnit) * 100), active: biz(user).ruleActive !== false });
  },
  async saveRules(user, { spendPerPoint, active = true }) {
    if (!(spendPerPoint > 0)) throw Object.assign(new Error("Spend per point must be greater than zero"), { status: 400 });
    biz(user).rules = { purchaseUnit: spendPerPoint / 100, pointsPerUnit: 1 }; // POS reads this too
    biz(user).ruleActive = active;
    return delay({ spendPerPoint, active });
  },
  async ownerRewards(user) { return delay(rewards.filter((r) => r.businessId === user.businessId)); },
  async saveReward(user, { id, name, requiredPoints }) {
    if (!name?.trim() || !(requiredPoints > 0)) throw Object.assign(new Error("Enter a name and points above zero"), { status: 400 });
    if (id) {
      const r = rewards.find((x) => x.id === id && x.businessId === user.businessId);
      if (!r) throw Object.assign(new Error("Reward not found"), { status: 404 });
      Object.assign(r, { name, requiredPoints });
      return delay(r);
    }
    const r = { id: "r" + Date.now(), businessId: user.businessId, name, requiredPoints, status: "active" };
    rewards.push(r);
    return delay(r);
  },
  async deleteReward(user, id) {
    const i = rewards.findIndex((x) => x.id === id && x.businessId === user.businessId);
    if (i < 0) throw Object.assign(new Error("Reward not found"), { status: 404 });
    rewards.splice(i, 1);
    return delay({ ok: true });
  },
  // Same shape as B's analytics getDashboard (trimmed to what the screens use).
  async getDashboard(user) {
    const mine = customers.filter((c) => c.businessId === user.businessId);
    return delay({
      summary: { totalCustomers: mine.length, pointsIssued: sum(issued), pointsRedeemed: sum(used) },
      sales: issued.map((pointsIssued, i) => ({ date: day(i), pointsIssued, pointsRedeemed: used[i] })),
      topCustomers: [...mine].sort((a, b) => b.points - a.points).map((c) => ({ customerId: c.id, name: c.name, spent: c.points * 100, visits: Math.ceil(c.points / 20) })),
    });
  },
  async getSubscription(user) { return delay({ active: biz(user).plan === "premium" }); },
  async listTenants() { return delay(Object.values(businesses).map((b) => ({ id: b.id, name: b.name, plan: b.plan, active: b.active }))); },
  async setTenantActive(id, active) {
    if (!businesses[id]) throw Object.assign(new Error("Business not found"), { status: 404 });
    businesses[id].active = active;
    return delay({ id, active });
  },
};
