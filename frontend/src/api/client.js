// Single place for all HTTP calls. Pages import { api } and never touch fetch directly.
// Tenant rule: we NEVER send businessId. The backend reads it from the JWT.
import { mockApi } from "./mock.js";

const BASE = import.meta.env.VITE_API_URL || "";
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

let token = null;
let onUnauthorized = () => {};
export const setToken = (t) => { token = t; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

async function http(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) onUnauthorized();
    throw Object.assign(new Error(data.message || data.error || `Request failed (${res.status})`), { status: res.status });
  }
  return data;
}

// Sandbox checkout link from E. The webhook (not the success page) unlocks paid features.
const CHECKOUT_URL = "https://sandbox-api.polar.sh/v1/checkout-links/polar_cl_ssgrvmovtXd82UXRheGnjRHBxMKtbgnORF7Qv41Ch5h/redirect";
// B's Reward model uses _id + pointsCost. The UI uses id + requiredPoints.
const rew = (r) => ({ id: r.id ?? r._id, name: r.name, requiredPoints: r.requiredPoints ?? r.pointsCost, active: r.active ?? (r.status ? r.status === "active" : true) });

// `user` is passed only to the mock so it can emulate tenant scoping.
export const api = (user) =>
  USE_MOCK
    ? {
        login: mockApi.login,
        me: () => mockApi.me(user),
        searchCustomers: (q) => mockApi.searchCustomers(user, q),
        createCustomer: (b) => mockApi.createCustomer(user, b),
        recordPurchase: (b) => mockApi.recordPurchase(user, b),
        listRewards: () => mockApi.listRewards(user),
        redeem: (b) => mockApi.redeem(user, b),
        myAccounts: () => mockApi.myAccounts(user),
        myHistory: () => mockApi.myHistory(user),
        myRewards: () => mockApi.myRewards(user),
        getRules: () => mockApi.getRules(user),
        saveRules: (b) => mockApi.saveRules(user, b),
        ownerRewards: () => mockApi.ownerRewards(user),
        saveReward: (b) => mockApi.saveReward(user, b),
        deleteReward: (id) => mockApi.deleteReward(user, id),
        getDashboard: () => mockApi.getDashboard(user),
        getSubscription: () => mockApi.getSubscription(user),
        getCheckoutUrl: async () => CHECKOUT_URL,
        listTenants: () => mockApi.listTenants(),
        setTenantActive: (id, active) => mockApi.setTenantActive(id, active),
      }
    : {
        login: (b) => http("/auth/login", { method: "POST", body: b }),
        me: () => http("/auth/me"),
        searchCustomers: (q) => http(`/customers?search=${encodeURIComponent(q || "")}`),
        createCustomer: (b) => http("/customers", { method: "POST", body: b }),
        recordPurchase: (b) => http("/purchases", { method: "POST", body: b }),
        listRewards: () => http("/rewards?status=active"),
        redeem: (b) => http("/redemptions", { method: "POST", body: b }),
        myAccounts: () => http("/me/accounts"),
        myHistory: () => http("/me/history"),
        myRewards: () => http("/me/rewards"),
        // D: owner + admin. Routes are a best guess until A/B confirm them.
        getRules: () => http("/rules"),
        saveRules: (b) => http("/rules", { method: "PUT", body: b }),
        ownerRewards: () => http("/rewards").then((l) => l.map(rew)),
        saveReward: ({ id, name, requiredPoints }) =>
          http(id ? `/rewards/${id}` : "/rewards", { method: id ? "PUT" : "POST", body: { name, pointsCost: requiredPoints } }),
        deleteReward: (id) => http(`/rewards/${id}`, { method: "DELETE" }),
        getDashboard: () => http("/analytics/dashboard"),
        getSubscription: () => http("/subscription"),
        // A's endpoint tags the checkout with the owner's businessId (from the token),
        // so E's Polar webhook knows which business to switch to the paid plan.
        getCheckoutUrl: () => http("/billing/checkout", { method: "POST" }).then((r) => r.url),
        listTenants: () => http("/admin/tenants").then((l) => l.map((t) => ({ ...t, id: t.id ?? t._id }))),
        setTenantActive: (id, active) => http(`/admin/tenants/${id}`, { method: "PATCH", body: { active } }),
      };
