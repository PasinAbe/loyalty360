# Loyalty360 frontend

## Run
    npm install
    cp .env.example .env     # VITE_USE_MOCK=true works without a backend
    npm run dev              # http://localhost:5173, /api proxies to localhost:4000

Mock logins (password `password`): cashier@abc.lk, owner@abc.lk, cashier@royal.lk, admin@loyalty360.lk, customer@demo.lk
Set `VITE_USE_MOCK=false` to use the real backend.

## Structure for D
- `src/components/ui.jsx`  shared kit: Card, Button, Field, Table, StatCard, Banner, Badge, Loading, EmptyState, `rs()`, `useAsync()`
- `src/components/Layout.jsx`  sidebar. Add your nav links in the `NAV` object
- `src/App.jsx`  routes. Your pages: `pages/owner/OwnerDashboard.jsx`, `pages/admin/AdminDashboard.jsx` (placeholders)
- `src/api/client.js`  add new calls in BOTH the mock and real branches
- `src/auth`  `useAuth()` for the user, `useApi()` for an API client

## Rules
- Never send businessId from the frontend.
- Pages use `useApi()`, not fetch.
- Show loading, empty and error states (Mon task).

## D's screens (owner + admin)
- Owner: `pages/owner/` Dashboard, Rules, Customers, Rewards, Analytics. Admin: `pages/admin/AdminDashboard.jsx`.
- API calls added to `api/client.js` (mock + real) and `api/mock.js`. Real routes are guesses until A/B confirm:
  GET/PUT /rules, GET/POST/PUT/DELETE /rewards, GET /analytics/dashboard, GET /subscription, GET /admin/tenants, PATCH /admin/tenants/:id
- Theme: `src/dark.css` is the dark purple theme (imported in main.jsx). Delete that import to get the light theme back.
- Money: loyalty rule `spendPerPoint` is in cents (10000 = Rs. 100 per point). The screen shows rupees.
- Subscribe opens the Polar sandbox checkout. Paid features must unlock from the webhook, not the success page.
