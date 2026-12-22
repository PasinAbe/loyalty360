
const whatsapp = require("./whatsapp.service");

function requireFields(data, fields) {
  for (const field of fields) {
    if (
      data[field] === undefined ||
      data[field] === null ||
      data[field] === ""
    ) {
      throw new Error(`Missing required event field: ${field}`);
    }
  }
}

async function handleCustomerRegistered(data) {
  requireFields(data, ["businessId", "customerId", "businessName"]);

  return whatsapp.sendCustomerWelcome({
    businessId: data.businessId,
    customerId: data.customerId,
    businessName: data.businessName
  });
}

async function handlePurchaseCompleted(data) {
  requireFields(data, [
    "businessId",
    "customerId",
    "businessName",
    "amount",
    "pointsEarned",
    "balance"
  ]);

  return whatsapp.sendCustomerPurchaseConfirmation({
    businessId: data.businessId,
    customerId: data.customerId,
    businessName: data.businessName,
    amount: data.amount,
    pointsEarned: data.pointsEarned,
    balance: data.balance
  });
}

async function handleRewardRedeemed(data) {
  requireFields(data, [
    "businessId",
    "customerId",
    "rewardName",
    "pointsRedeemed",
    "remainingBalance",
    "businessName"
  ]);

  return whatsapp.sendCustomerRewardRedemption({
    businessId: data.businessId,
    customerId: data.customerId,
    rewardName: data.rewardName,
    pointsRedeemed: data.pointsRedeemed,
    remainingBalance: data.remainingBalance,
    businessName: data.businessName
  });
}

async function dispatchWhatsAppEvent(event) {
  if (!event || typeof event !== "object" || !event.data) {
    throw new Error("Invalid WhatsApp event");
  }

  switch (event.type) {
    case "customer.registered":
      return handleCustomerRegistered(event.data);

    case "purchase.completed":
      return handlePurchaseCompleted(event.data);

    case "reward.redeemed":
      return handleRewardRedeemed(event.data);

    default:
      throw new Error(`Unsupported WhatsApp event: ${event.type}`);
  }
}

module.exports = {
  handleCustomerRegistered,
  handlePurchaseCompleted,
  handleRewardRedeemed,
  dispatchWhatsAppEvent
};
