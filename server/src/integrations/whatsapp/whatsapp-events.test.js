
const test = require("node:test");
const assert = require("node:assert/strict");

const whatsapp = require("./whatsapp.service");
const events = require("./whatsapp.events");

test("Customer registration sends welcome message", async () => {
  const original = whatsapp.sendCustomerWelcome;

  try {
    whatsapp.sendCustomerWelcome = async (data) => {
      assert.equal(data.businessId, "business1");
      assert.equal(data.customerId, "customer1");
      assert.equal(data.businessName, "Loyalty360 Shop");
      return { success: true };
    };

    const result = await events.dispatchWhatsAppEvent({
      type: "customer.registered",
      data: {
        businessId: "business1",
        customerId: "customer1",
        businessName: "Loyalty360 Shop"
      }
    });

    assert.deepEqual(result, { success: true });
  } finally {
    whatsapp.sendCustomerWelcome = original;
  }
});

test("Purchase completion sends loyalty points confirmation", async () => {
  const original = whatsapp.sendCustomerPurchaseConfirmation;

  try {
    whatsapp.sendCustomerPurchaseConfirmation = async (data) => {
      assert.equal(data.businessId, "business1");
      assert.equal(data.customerId, "customer1");
      assert.equal(data.businessName, "Loyalty360 Shop");
      assert.equal(data.amount, 2500);
      assert.equal(data.pointsEarned, 50);
      assert.equal(data.balance, 250);
      return { success: true };
    };

    const result = await events.dispatchWhatsAppEvent({
      type: "purchase.completed",
      data: {
        businessId: "business1",
        customerId: "customer1",
        businessName: "Loyalty360 Shop",
        amount: 2500,
        pointsEarned: 50,
        balance: 250
      }
    });

    assert.deepEqual(result, { success: true });
  } finally {
    whatsapp.sendCustomerPurchaseConfirmation = original;
  }
});

test("Reward redemption sends redemption confirmation", async () => {
  const original = whatsapp.sendCustomerRewardRedemption;

  try {
    whatsapp.sendCustomerRewardRedemption = async (data) => {
      assert.equal(data.businessId, "business1");
      assert.equal(data.customerId, "customer1");
      assert.equal(data.rewardName, "Free Coffee");
      assert.equal(data.pointsRedeemed, 100);
      assert.equal(data.remainingBalance, 250);
      assert.equal(data.businessName, "Loyalty360 Shop");
      return { success: true };
    };

    const result = await events.dispatchWhatsAppEvent({
      type: "reward.redeemed",
      data: {
        businessId: "business1",
        customerId: "customer1",
        rewardName: "Free Coffee",
        pointsRedeemed: 100,
        remainingBalance: 250,
        businessName: "Loyalty360 Shop"
      }
    });

    assert.deepEqual(result, { success: true });
  } finally {
    whatsapp.sendCustomerRewardRedemption = original;
  }
});

test("Rejects event with missing required fields", async () => {
  await assert.rejects(
    events.dispatchWhatsAppEvent({
      type: "customer.registered",
      data: { customerId: "customer1" }
    }),
    /Missing required event field/
  );
});

test("Rejects unsupported event type", async () => {
  await assert.rejects(
    events.dispatchWhatsAppEvent({
      type: "unknown.event",
      data: {}
    }),
    /Unsupported WhatsApp event/
  );
});
