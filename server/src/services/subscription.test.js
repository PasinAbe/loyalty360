const test = require("node:test");
const assert = require("node:assert/strict");

const Business = require("../models/Business");
const {
  isPremiumBusiness,
  getBusinessPlan,
  requirePremium
} = require("./subscription.service");

test("Active paid business with subscription gets Premium access", async () => {
  const originalFindById = Business.findById;

  try {
    Business.findById = () => ({
      select: async () => ({
        plan: "paid",
        status: "active",
        polarSubscriptionId: "sub_test_123"
      })
    });

    assert.equal(await isPremiumBusiness("business123"), true);
    assert.equal(await getBusinessPlan("business123"), "premium");
    assert.equal(await requirePremium("business123"), true);
  } finally {
    Business.findById = originalFindById;
  }
});

test("Free business does not get Premium access", async () => {
  const originalFindById = Business.findById;

  try {
    Business.findById = () => ({
      select: async () => ({
        plan: "free",
        status: "active",
        polarSubscriptionId: null
      })
    });

    assert.equal(await isPremiumBusiness("business123"), false);
    assert.equal(await getBusinessPlan("business123"), "free");

    await assert.rejects(
      requirePremium("business123"),
      /Premium subscription required/
    );
  } finally {
    Business.findById = originalFindById;
  }
});

test("Inactive business does not get Premium access", async () => {
  const originalFindById = Business.findById;

  try {
    Business.findById = () => ({
      select: async () => ({
        plan: "paid",
        status: "inactive",
        polarSubscriptionId: "sub_test_123"
      })
    });

    assert.equal(await isPremiumBusiness("business123"), false);
    assert.equal(await getBusinessPlan("business123"), "free");
  } finally {
    Business.findById = originalFindById;
  }
});

test("Business without a subscription ID does not get Premium access", async () => {
  const originalFindById = Business.findById;

  try {
    Business.findById = () => ({
      select: async () => ({
        plan: "paid",
        status: "active",
        polarSubscriptionId: null
      })
    });

    assert.equal(await isPremiumBusiness("business123"), false);
    assert.equal(await getBusinessPlan("business123"), "free");
  } finally {
    Business.findById = originalFindById;
  }
});