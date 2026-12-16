const Business = require('../models/Business');
const Customer = require('../models/Customer');

// One place that answers "may we send this customer a WhatsApp message?".
// E's messaging service and the event bus both use it, so the rules cannot drift apart.
//
//   allowed false + reason:
//     business_inactive  the platform admin switched the business off
//     customer_not_found no such customer IN THIS business (tenant check)
//     plan_not_paid      Free plan: messaging is a paid feature
//     no_consent         the customer never opted in to WhatsApp
async function getEligibility(businessId, customerId) {
  const [business, customer] = await Promise.all([
    Business.findById(businessId).select('name plan status'),
    Customer.findOne({ _id: customerId, businessId }).select('name phone consentWhatsApp'),
  ]);

  if (!business || business.status !== 'active') return { allowed: false, reason: 'business_inactive' };
  if (!customer) return { allowed: false, reason: 'customer_not_found' };
  if (business.plan !== 'paid') return { allowed: false, reason: 'plan_not_paid', plan: business.plan };
  if (!customer.consentWhatsApp) return { allowed: false, reason: 'no_consent', plan: business.plan };

  return {
    allowed: true,
    plan: business.plan,
    businessName: business.name,
    customerName: customer.name,
    phone: customer.phone,
  };
}

// Business-level check only (no customer), e.g. to show "Upgrade to send messages" in the owner screen.
async function canUseMessaging(businessId) {
  const business = await Business.findById(businessId).select('plan status');
  return Boolean(business && business.status === 'active' && business.plan === 'paid');
}

module.exports = { getEligibility, canUseMessaging };
