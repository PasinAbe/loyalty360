const Business = require("../models/Business");

/**
 * Check whether a business has an active Premium subscription.
 */
async function isPremiumBusiness(businessId) {
  const business = await Business.findById(businessId).select(
    "plan status polarSubscriptionId"
  );

  if (!business || business.status !== "active") {
    return false;
  }

  return business.plan === "paid" &&
    Boolean(business.polarSubscriptionId);
}

/**
 * Get the current subscription plan.
 */
async function getBusinessPlan(businessId) {
  const business = await Business.findById(businessId).select(
    "plan status polarSubscriptionId"
  );

  if (!business || business.status !== "active") {
    return "free";
  }

  if (
    business.plan === "paid" &&
    business.polarSubscriptionId
  ) {
    return "premium";
  }

  return "free";
}

/**
 * Require Premium access.
 */
async function requirePremium(businessId) {
  const premium = await isPremiumBusiness(businessId);

  if (!premium) {
    throw new Error("Premium subscription required");
  }

  return true;
}

module.exports = {
  isPremiumBusiness,
  getBusinessPlan,
  requirePremium
};