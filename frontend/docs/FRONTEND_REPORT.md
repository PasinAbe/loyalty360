# Frontend report (Member C)

## Scope
Cashier POS and customer portal, plus the shared React shell used by every screen.

## What was built
- Vite + React + React Router. Routes: /login, /pos (cashier, owner), /portal (customer), /owner, /admin.
- Auth: JWT stored in the browser, `ProtectedRoute` sends a user without the right role to their own home page. A 401 from the API logs the user out. This is only convenience: the backend enforces roles and tenants.
- API client in one file (`src/api/client.js`). The frontend never sends `businessId`; the backend reads it from the token.
- Cashier POS: debounced customer search, new customer with WhatsApp opt-in, points preview using floor(amount / unit) x points, purchase, reward redemption.
- Customer portal: balances kept separate per business, rewards with "ready" or "N more points", history.
- Shared UI kit (`src/components/ui.jsx`) so owner and admin screens look the same.
- Error boundary, loading, empty and error states on every data screen. Phone-friendly layout.

## Safety decisions
- Each purchase and redemption sends a `requestId`. It is reused when the cashier retries and renewed only after success or a definite rejection, so a double-click cannot add points twice.
- The points preview is labelled as a preview. The server calculates the real value.
- The Redeem button is disabled when the balance is too low, and the server still rejects it.

## Tested
- Build passes. The mock API checks: 5,000 at 1 point per Rs. 100 gives 50 points; duplicate request ID adds nothing; negative amount rejected; another business's customer is not found; redeeming with too few points is rejected.
- Not yet tested against the real backend.

## Known limitations
- Purchase amount is sent in rupees, not integer minor units. One line to change if B prefers cents.
- No pagination on the customer list.
- Mock mode data resets on page refresh.
