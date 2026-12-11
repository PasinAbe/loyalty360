const Customer = require('../models/Customer');
const Business = require('../models/Business');

// everything the messaging service needs, in one call
async function getMessageContext(businessId, customerId) {
  const [customer, business] = await Promise.all([
    Customer.findOne({ _id: customerId, businessId }), // scoped by businessId
    Business.findById(businessId),
  ]);
  if (!customer || !business) return null;
  return {
    businessName: business.name,
    plan: business.plan,                    // 'free' | 'paid'
    customerId: customer._id,
    customerName: customer.name,
    phone: customer.phone,                  // E.164
    consentWhatsApp: customer.consentWhatsApp,
  };
}

module.exports = { getMessageContext };
