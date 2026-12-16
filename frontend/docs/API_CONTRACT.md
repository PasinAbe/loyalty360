# API contract the frontend assumes (confirm with A and B)

Base: `/api`. All routes except login need `Authorization: Bearer <jwt>`.
The frontend NEVER sends `businessId`. The backend reads it from the JWT.
Errors: non-2xx with JSON `{ "message": "human readable text" }`. 401 logs the user out.

| Method | Path | Body / query | Returns |
|---|---|---|---|
| POST | /auth/login | `{email, password}` | `{token, user:{email,name,role,businessId?}}` |
| GET | /auth/me | | `{...user, business:{id,name,plan,rules:{purchaseUnit,pointsPerUnit}}}` |
| GET | /customers?search= | | `[{id,name,phone,email,points,consent:{whatsapp}}]` (this tenant only) |
| POST | /customers | `{name,phone,email?,consent:{whatsapp}}` | created customer. 409 if phone exists |
| POST | /purchases | `{customerId,purchaseAmount,requestId}` | `{pointsEarned,balance,duplicate?}` |
| GET | /rewards?status=active | | `[{id,name,requiredPoints,status}]` |
| POST | /redemptions | `{customerId,rewardId,requestId}` | `{balance,pointsUsed,rewardName}` |
| GET | /me/accounts | customer role | `[{businessId,businessName,points}]` |
| GET | /me/history | customer role | `[{type,businessName,amount?,rewardName?,points,createdAt}]` |

Open questions:
1. `purchaseAmount` is rupees (can have decimals). If B wants integer minor units (cents), change one line in POS.jsx.
2. Customer `points` is the balance for the logged-in tenant (from loyalty_accounts).
3. Duplicate `requestId` returns 200 with the original result plus `duplicate:true`.

Added: `GET /me/rewards` (customer role) returns `[{id,businessId,businessName,name,requiredPoints,status}]` for businesses the customer belongs to.
Redemption errors: 400 `{message:"Insufficient points"}` or `{message:"Reward is inactive"}`, balance unchanged.
