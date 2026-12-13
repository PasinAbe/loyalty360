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
| GET | /subscription | owner | `{active, plan}` |
| POST | /billing/checkout | owner | creates a Polar checkout tagged with the owner's businessId -> `{url}` |
| GET | /me/accounts, /me/history, /me/rewards | customer | portal |
| GET | /admin/tenants | admin | `[{id,name,plan,active}]` |
| PATCH | /admin/tenants/:id | admin | `{active:true|false}` |
| GET | /admin/overview | admin | B's `adminOverview` |

## Events (A -> E)
After the database work succeeds, routes emit events (src/events/bus.js). The bus checks tenant, consent and Free/Paid plan
(src/services/messaging.js `getEligibility`) and then calls E's `dispatchWhatsAppEvent` (src/integrations/whatsapp/whatsapp.events.js).

| Event | Emitted by | data |
|---|---|---|
| customer.registered | POST /customers | businessId, businessName, customerId |
| purchase.completed | POST /purchases (not on duplicate requestId) | businessId, businessName, customerId, orderNumber, deliveryDate, pointsEarned, balance, amount |
| reward.redeemed | POST /redemptions (not on duplicate requestId) | businessId, businessName, customerId, rewardName, pointsRedeemed, remainingBalance |

E: mount the webhooks in `src/app.js` BEFORE `express.json()` (marked with a comment).
