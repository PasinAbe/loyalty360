const Customer = require("../../models/Customer");
const MessageLog = require("../../models/MessageLog");
async function sendOrderConfirmation(to, customerName, orderNumber, deliveryDate) {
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
          name: "jaspers_market_order_confirmation_v1",
          language: { code: "en_US" },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: customerName },
                { type: "text", text: orderNumber },
                { type: "text", text: deliveryDate }
              ]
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

async function sendCustomerOrderConfirmation({
  businessId,
  customerId,
  orderNumber,
  deliveryDate
}) {
  // Find the customer within the authenticated business.
  const customer = await Customer.findOne({
    _id: customerId,
    businessId
  });

  if (!customer) {
    throw new Error("Customer not found for this business");
  }

  // Never send WhatsApp messages without consent.
  if (customer.consentWhatsApp !== true) {
    throw new Error("Customer has not given WhatsApp consent");
  }

  // Create a message log.
  const messageLog = await MessageLog.create({
    businessId,
    customerId: customer._id,
    channel: "whatsapp",
    template: "jaspers_market_order_confirmation_v1",
    status: "queued"
  });

  try {
    const result = await sendOrderConfirmation(
      customer.phone,
      customer.name,
      orderNumber,
      deliveryDate
    );

    await MessageLog.findByIdAndUpdate(messageLog._id, {
      status: "sent",
      providerMessageId: result.messages?.[0]?.id
    });

    return result;
  } catch (error) {
    await MessageLog.findByIdAndUpdate(messageLog._id, {
      status: "failed"
    });

    throw error;
  }
}


module.exports = {
  sendOrderConfirmation,
  sendCustomerOrderConfirmation
};