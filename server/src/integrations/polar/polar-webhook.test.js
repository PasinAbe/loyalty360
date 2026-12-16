
const test = require("node:test");
const assert = require("node:assert/strict");

const Business = require("../../models/Business");
const { processSubscriptionEvent } = require("./polar.webhook");

// Test 1: Activate Premium subscription
test("Activates Premium for an active subscription", async () => {
  const original = Business.findOneAndUpdate;

  try {
    Business.findOneAndUpdate = async (filter, update) => {
      assert.equal(filter._id, "business123");
      assert.equal(update.$set.plan, "paid");
      assert.equal(update.$set.polarSubscriptionId, "sub123");

      return { _id: "business123" };
    };

    await processSubscriptionEvent({
      type: "subscription.active",
      data: {
        id: "sub123",
        status: "active",
        metadata: {
          businessId: "business123"
        }
      }
    });
  } finally {
    Business.findOneAndUpdate = original;
  }
});

// Test 2: Downgrade matching canceled subscription
test("Downgrades matching canceled subscription to Free", async () => {
  const original = Business.findOneAndUpdate;

  try {
    Business.findOneAndUpdate = async (filter, update) => {
      assert.equal(filter._id, "business123");
      assert.equal(filter.polarSubscriptionId, "sub123");
      assert.equal(update.$set.plan, "free");

      return { _id: "business123" };
    };

    await processSubscriptionEvent({
      type: "subscription.canceled",
      data: {
        id: "sub123",
        metadata: {
          businessId: "business123"
        }
      }
    });
  } finally {
    Business.findOneAndUpdate = original;
  }
});

// Test 3: Do not downgrade a different subscription
test("Does not downgrade a different subscription", async () => {
  const original = Business.findOneAndUpdate;
  let called = false;

  try {
    Business.findOneAndUpdate = async (filter, update) => {
      called = true;

      assert.equal(filter._id, "business123");
      assert.equal(filter.polarSubscriptionId, "old-subscription");
      assert.equal(update.$set.plan, "free");

      return null;
    };

    await processSubscriptionEvent({
      type: "subscription.canceled",
      data: {
        id: "old-subscription",
        metadata: {
          businessId: "business123"
        }
      }
    });

    assert.equal(called, true);
  } finally {
    Business.findOneAndUpdate = original;
  }
});

// Test 4: Ignore event without business metadata
test("Does not update when business metadata is missing", async () => {
  const original = Business.findOneAndUpdate;
  let called = false;

  try {
    Business.findOneAndUpdate = async () => {
      called = true;
    };

    await processSubscriptionEvent({
      type: "subscription.active",
      data: {
        id: "sub123",
        status: "active",
        metadata: {}
      }
    });

    assert.equal(called, false);
  } finally {
    Business.findOneAndUpdate = original;
  }
});
