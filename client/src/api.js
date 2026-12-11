// Dummy data. API eka lesthi unama me file eke functions witharak wenas karanna.
// businessId kawadawath yawanna epa: backend eka login token eken gannawa.
const seed = {
  // spendPerPoint cents walin: 10000 = Rs.100 ta point 1
  rules: { spendPerPoint: 10000, active: true },
  customers: [
    { id: 1, name: 'Nimal Perera', phone: '0770000001', points: 120 },
    { id: 2, name: 'Kavitha Raj', phone: '0770000002', points: 45 },
    { id: 3, name: 'Fathima Rizna', phone: '0770000003', points: 310 },
  ],
  rewards: [
    { _id: '1', name: 'Free Milk Packet', pointsCost: 50, active: true },
    { _id: '2', name: 'Rs. 500 Voucher', pointsCost: 200, active: true },
  ],
  tenants: [
    { id: 1, name: 'ABC Supermarket', active: true },
    { id: 2, name: 'Royal Restaurant', active: true },
  ],
  subscription: { active: false },
}

// Backend (B ge analytics service) eken ena format ekata dummy data
const issued = [100, 130, 80, 150, 170, 220, 140, 120, 90, 160, 140, 210, 260, 190]
const redeemed = [0, 50, 50, 0, 100, 200, 50, 50, 0, 50, 200, 100, 250, 50]
const colombo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' })
const total = (list) => list.reduce((a, b) => a + b, 0)

const dummyDashboard = () => ({
  summary: { totalCustomers: 3, pointsIssued: total(issued), pointsRedeemed: total(redeemed) },
  sales: issued.map((pointsIssued, i) => ({
    date: colombo.format(new Date(Date.now() - (13 - i) * 86400000)),
    pointsIssued, pointsRedeemed: redeemed[i],
  })),
  topCustomers: [
    { customerId: 3, name: 'Fathima Rizna', spent: 31000, visits: 12 },
    { customerId: 1, name: 'Nimal Perera', spent: 12000, visits: 6 },
    { customerId: 2, name: 'Kavitha Raj', spent: 4500, visits: 2 },
  ],
})

// Chart walata [label, value] list dekak hadanawa
export const toSeries = (sales, format) => {
  const label = (date) => new Date(date + 'T00:00:00').toLocaleDateString('en-US', format)
  return {
    earned: sales.map((d) => [label(d.date), d.pointsIssued]),
    redeemed: sales.map((d) => [label(d.date), d.pointsRedeemed]),
  }
}

const read = (key) => {
  try { return JSON.parse(localStorage.getItem('l360v2_' + key)) ?? seed[key] }
  catch { return seed[key] }
}
const write = (key, value) => {
  try { localStorage.setItem('l360v2_' + key, JSON.stringify(value)) } catch {}
  return value
}

export const api = {
  getRules: async () => read('rules'),
  saveRules: async (rules) => write('rules', rules),
  getCustomers: async () => read('customers'),
  getRewards: async () => read('rewards').filter((r) => r.active !== false),
  saveReward: async (reward) => {
    const list = read('rewards')
    write('rewards', reward._id
      ? list.map((r) => (r._id === reward._id ? reward : r))
      : [...list, { ...reward, _id: String(Date.now()), active: true }])
    return api.getRewards()
  },
  deleteReward: async (id) => {
    write('rewards', read('rewards').filter((r) => r._id !== id))
    return api.getRewards()
  },
  getTenants: async () => read('tenants'),
  setTenantActive: async (id, active) =>
    write('tenants', read('tenants').map((t) => (t.id === id ? { ...t, active } : t))),
  getDashboard: async () => dummyDashboard(),
  getSubscription: async () => read('subscription'),
  // E denna Polar checkout URL eka methanata
  getCheckoutUrl: async () =>'https://sandbox-api.polar.sh/v1/checkout-links/polar_cl_ssgrvmovtXd82UXRheGnjRHBxMKtbgnORF7Qv41Ch5h/redirect',
}
