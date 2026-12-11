// Dummy data. API eka lesthi unama me file eke functions witharak wenas karanna.
// businessId kawadawath yawanna epa: backend eka login token eken gannawa.
const seed = {
  rules: { spendAmount: 100, points: 1, minPurchase: 0 },
  customers: [
    { id: 1, name: 'Nimal Perera', phone: '0770000001', points: 120 },
    { id: 2, name: 'Kavitha Raj', phone: '0770000002', points: 45 },
    { id: 3, name: 'Fathima Rizna', phone: '0770000003', points: 310 },
  ],
  rewards: [
    { id: 1, name: 'Free Milk Packet', cost: 50 },
    { id: 2, name: 'Rs. 500 Voucher', cost: 200 },
  ],
  tenants: [
    { id: 1, name: 'ABC Supermarket', active: true },
    { id: 2, name: 'Royal Restaurant', active: true },
  ],
  analytics: {
    earned: [['Mon', 120], ['Tue', 90], ['Wed', 160], ['Thu', 140], ['Fri', 210], ['Sat', 260], ['Sun', 190]],
    redeemed: [['Mon', 50], ['Tue', 0], ['Wed', 50], ['Thu', 200], ['Fri', 100], ['Sat', 250], ['Sun', 50]],
  },
  subscription: { active: false },
}

const read = (key) => {
  try { return JSON.parse(localStorage.getItem('l360_' + key)) ?? seed[key] }
  catch { return seed[key] }
}
const write = (key, value) => {
  try { localStorage.setItem('l360_' + key, JSON.stringify(value)) } catch {}
  return value
}

export const api = {
  getRules: async () => read('rules'),
  saveRules: async (rules) => write('rules', rules),
  getCustomers: async () => read('customers'),
  getRewards: async () => read('rewards'),
  saveReward: async (reward) => {
    const list = read('rewards')
    return write('rewards', reward.id
      ? list.map((r) => (r.id === reward.id ? reward : r))
      : [...list, { ...reward, id: Date.now() }])
  },
  deleteReward: async (id) => write('rewards', read('rewards').filter((r) => r.id !== id)),
  getTenants: async () => read('tenants'),
  setTenantActive: async (id, active) =>
    write('tenants', read('tenants').map((t) => (t.id === id ? { ...t, active } : t))),
  getAnalytics: async () => read('analytics'),
  getSubscription: async () => read('subscription'),
  // E denna Polar checkout URL eka methanata
  getCheckoutUrl: async () =>'https://sandbox-api.polar.sh/v1/checkout-links/polar_cl_ssgrvmovtXd82UXRheGnjRHBxMKtbgnORF7Qv41Ch5h/redirect',
}
