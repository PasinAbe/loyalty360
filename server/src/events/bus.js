const { EventEmitter } = require('events');
const { getEligibility } = require('../services/messaging');

// Internal event bus. Routes call emitEvent() AFTER the database work succeeded.
// Event types and payloads match E's dispatchWhatsAppEvent():
//   customer.registered  { businessId, businessName, customerId }
//   purchase.completed   { businessId, businessName, customerId, orderNumber, deliveryDate, pointsEarned, balance, amount }
//   reward.redeemed      { businessId, businessName, customerId, rewardName, pointsRedeemed, remainingBalance }
// businessId is ALWAYS the one from the user's token (req.businessId), never from the request body.
const bus = new EventEmitter();

// E's dispatcher is loaded lazily so the API runs fine before E's code is merged.
let dispatcher;
let warned = false;
function loadDispatcher() {
  if (dispatcher !== undefined) return dispatcher;
  try {
    dispatcher = require('../integrations/whatsapp/whatsapp.events').dispatchWhatsAppEvent;
  } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND') throw err;
    dispatcher = null;
    if (!warned) { warned = true; console.warn('[events] WhatsApp integration not installed yet, events are skipped'); }
  }
  return dispatcher;
}

bus.on('event', async (event) => {
  try {
    const { businessId, customerId } = event.data;
    // consent + Free/Paid plan + tenant check, before anything is sent
    const eligibility = await getEligibility(businessId, customerId);
    if (!eligibility.allowed) {
      console.log(`[events] ${event.type} skipped: ${eligibility.reason}`);
      return;
    }
    const dispatch = loadDispatcher();
    if (dispatch) await dispatch(event);
  } catch (err) {
    // a messaging failure must never break a purchase or a redemption
    console.error(`[events] ${event.type} failed:`, err.message);
  }
});

// Fire and forget: the HTTP response never waits for WhatsApp.
function emitEvent(type, data) {
  setImmediate(() => bus.emit('event', { type, data }));
}

module.exports = { bus, emitEvent };
