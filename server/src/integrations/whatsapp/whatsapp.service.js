 
const Customer = require("../../models/Customer");
const MessageLog = require("../../models/MessageLog");
const User = require("../../models/User");

async function sendTemplate(to, templateName, parameters, language = "en") {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v25.0";

  if (!token || !phoneNumberId) {
    throw new Error("WhatsApp environment variables are missing");
  }

  const response = await fetch(
    `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          components: [
            {
              type: "body",
              parameters: parameters.map(value => ({
                type: "text",
                text: String(value)
              }))
            }
          ]
        }
      })
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(`WhatsApp API error: ${JSON.stringify(result)}`);
  }

  return result;
}

async function sendCustomerTemplate({
  businessId,
  customerId,
  templateName,
  parameters,
  language = "en"
}) {
  const customer = await Customer.findOne({
    _id: customerId,
    businessId
  });

  if (!customer) {
    throw new Error("Customer not found for this business");
  }

  if (customer.consentWhatsApp !== true) {
    throw new Error("Customer has not given WhatsApp consent");
  }

  const messageLog = await MessageLog.create({
    businessId,
    customerId: customer._id,
    channel: "whatsapp",
    template: templateName,
    status: "queued"
  });

  try {
    const result = await sendTemplate(
      customer.phone,
      templateName,
      parameters,
      language
    );

    await MessageLog.findByIdAndUpdate(messageLog._id, {
      status: "sent",
      providerMessageId: result.messages?.[0]?.id
    });

    return result;
  } catch (error) {
    await MessageLog.findByIdAndUpdate(messageLog._id, {
      status: "failed",
      failureDetails: [{ message: error.message }]
    });

    throw error;
  }
}

async function sendCustomerOrderConfirmation({
  businessId,
  customerId,
  orderNumber,
  deliveryDate
}) {
  const customer = await Customer.findOne({
    _id: customerId,
    businessId
  });

  if (!customer) {
    throw new Error("Customer not found for this business");
  }

  return sendCustomerTemplate({
    businessId,
    customerId,
    templateName: "jaspers_market_order_confirmation_v1",
    parameters: [customer.name, orderNumber, deliveryDate]
  });
}

async function sendCustomerPurchaseConfirmation({
  businessId,
  customerId,
  businessName,
  amount,
  pointsEarned,
  balance
}) {
  const customer = await Customer.findOne({
    _id: customerId,
    businessId
  });

  if (!customer) {
    throw new Error("Customer not found for this business");
  }

  return sendCustomerTemplate({
    businessId,
    customerId,
    templateName: "loyalty360_purchase_confirmation",
    parameters: [
      customer.name,
      businessName,
      amount,
      pointsEarned,
      balance
    ],
    language: "en"
  });
}

async function sendCustomerWelcome({
  businessId,
  customerId,
  businessName
}) {
  const customer = await Customer.findOne({
    _id: customerId,
    businessId
  });

  if (!customer) {
    throw new Error("Customer not found for this business");
  }

  return sendCustomerTemplate({
    businessId,
    customerId,
    templateName: "loyalty360_customer_welcome",
    parameters: [businessName, customer.name],
    language: "en"
  });
}

async function sendCustomerRewardRedemption({
  businessId,
  customerId,
  rewardName,
  pointsRedeemed,
  remainingBalance
}) {
  const customer = await Customer.findOne({
    _id: customerId,
    businessId
  });

  if (!customer) {
    throw new Error("Customer not found for this business");
  }

  return sendCustomerTemplate({
    businessId,
    customerId,
    templateName: "_loyalty360_reward_redemption",
    parameters: [
      customer.name,
      rewardName,
      pointsRedeemed,
      remainingBalance
    ],
    language: "en"
  });
}

async function sendOwnerPremiumActivated({ businessId, businessName }) {
  const owner = await User.findOne({
    businessId,
    role: "owner",
    active: true
  });

  if (!owner) {
    throw new Error("Business owner not found");
  }

  if (!owner.whatsappPhone) {
    throw new Error("Owner WhatsApp number is missing");
  }

  const templateName = process.env.WHATSAPP_PREMIUM_TEMPLATE;

  if (!templateName) {
    throw new Error("WHATSAPP_PREMIUM_TEMPLATE is missing");
  }

  return sendTemplate(
    owner.whatsappPhone,
    templateName,
    [owner.name, businessName],
    "en"
  );
}

module.exports = {
  sendTemplate,
  sendCustomerTemplate,
  sendCustomerOrderConfirmation,
  sendCustomerPurchaseConfirmation,
  sendCustomerWelcome,
  sendCustomerRewardRedemption,
  sendOwnerPremiumActivated
};

