const Customer = require('../models/Customer');
const Business = require('../models/Business');

// E ගේ messaging service එකට ඕන සියල්ල එකම call එකකින්
async function getMessageContext(businessId, customerId) {
  const [customer, business] = await Promise.all([
    Customer.findOne({ _id: customerId, businessId }), // businessId එකත් එක්ක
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
