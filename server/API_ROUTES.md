# Loyalty360 API routes (A: auth, tenant isolation, admin)

Base `/api`, port 4000. Errors are `{ "message": "..." }`. `businessId` is read from the JWT, never from the request.

| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | /auth/login | public | `{email,password}` -> `{token,user}` |
| GET | /auth/me | any | user + `business:{id,name,plan,rules}` |
| GET | /customers?search= | owner, cashier | this business only, with points |
| POST | /customers | owner, cashier | `{name,phone,consent:{whatsapp}}`, 409 if phone exists |
| POST | /purchases | owner, cashier | `{customerId,purchaseAmount,requestId}` |
| GET | /rewards?status=active | owner, cashier | |
| POST / PUT / DELETE | /rewards, /rewards/:id | owner | PUT `{name,pointsCost,active}` |
| POST | /redemptions | owner, cashier | `{customerId,rewardId,requestId}`, 400 Insufficient points |
| GET | /rules | owner | `{spendPerPoint (cents), active}` |
| PUT | /rules | owner | `{spendPerPoint, active}` |
| GET | /analytics/dashboard | owner | B's `getDashboard` |
| GET | /subscription | owner | `{active, plan}` (E can extend) |
| GET | /me/accounts, /me/history, /me/rewards | customer | portal |
| GET | /admin/tenants | admin | `[{id,name,plan,active}]` |
| PATCH | /admin/tenants/:id | admin | `{active:true|false}` |
| GET | /admin/overview | admin | B's `adminOverview` |

E: mount the Polar webhook in `src/app.js` BEFORE `express.json()` (marked with a comment).
E: the WhatsApp hooks are marked `// E:` in routes/customers.js, purchases.js and redemptions.js.
