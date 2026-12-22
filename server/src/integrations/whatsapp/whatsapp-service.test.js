
const test = require("node:test");
const assert = require("node:assert/strict");

const Customer = require("../../models/Customer");
const MessageLog = require("../../models/MessageLog");
const whatsapp = require("./whatsapp.service");

test("Reward redemption uses the exact Meta template and four parameters", async () => {
  const originalFindOne = Customer.findOne;
  const originalCreate = MessageLog.create;
  const originalUpdate = MessageLog.findByIdAndUpdate;
  const originalFetch = global.fetch;

  const originalToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const originalPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  let requestBody;

  try {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "test-phone-id";

    Customer.findOne = async () => ({
      _id: "customer1",
      name: "Test Customer",
      phone: "94770000000",
      consentWhatsApp: true
    });

    MessageLog.create = async () => ({ _id: "message-log-1" });
    MessageLog.findByIdAndUpdate = async () => ({});

    global.fetch = async (url, options) => {
      requestBody = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({
          messages: [{ id: "wamid.test123" }]
        })
      };
    };

    await whatsapp.sendCustomerRewardRedemption({
      businessId: "business1",
      customerId: "customer1",
      rewardName: "Free Coffee",
      pointsRedeemed: 100,
      remainingBalance: 250
    });

    assert.equal(requestBody.template.name, "_loyalty360_reward_redemption");

    assert.deepEqual(
      requestBody.template.components[0].parameters,
      [
        { type: "text", text: "Test Customer" },
        { type: "text", text: "Free Coffee" },
        { type: "text", text: "100" },
        { type: "text", text: "250" }
      ]
    );

    console.log("PASS: Reward template name and four parameters verified.");
  } finally {
    Customer.findOne = originalFindOne;
    MessageLog.create = originalCreate;
    MessageLog.findByIdAndUpdate = originalUpdate;
    global.fetch = originalFetch;

    if (originalToken === undefined) delete process.env.WHATSAPP_ACCESS_TOKEN;
    else process.env.WHATSAPP_ACCESS_TOKEN = originalToken;

    if (originalPhoneId === undefined) delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    else process.env.WHATSAPP_PHONE_NUMBER_ID = originalPhoneId;
  }
});

test("Purchase confirmation uses the correct Meta template and variable order", async () => {
  const originalFindOne = Customer.findOne;
  const originalCreate = MessageLog.create;
  const originalUpdate = MessageLog.findByIdAndUpdate;
  const originalFetch = global.fetch;

  const originalToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const originalPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  let requestBody;

  try {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "test-phone-id";

    Customer.findOne = async () => ({
      _id: "customer1",
      name: "Test Customer",
      phone: "94770000000",
      consentWhatsApp: true
    });

    MessageLog.create = async () => ({ _id: "message-log-2" });
    MessageLog.findByIdAndUpdate = async () => ({});

    global.fetch = async (url, options) => {
      requestBody = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({
          messages: [{ id: "wamid.purchase123" }]
        })
      };
    };

    await whatsapp.sendCustomerPurchaseConfirmation({
      businessId: "business1",
      customerId: "customer1",
      businessName: "Loyalty360 Shop",
      amount: 2500,
      pointsEarned: 50,
      balance: 250
    });

    assert.equal(requestBody.template.name, "loyalty360_purchase_confirmation");
    assert.equal(requestBody.template.language.code, "en");

    assert.deepEqual(
      requestBody.template.components[0].parameters,
      [
        { type: "text", text: "Test Customer" },
        { type: "text", text: "Loyalty360 Shop" },
        { type: "text", text: "2500" },
        { type: "text", text: "50" },
        { type: "text", text: "250" }
      ]
    );

    console.log("PASS: Purchase template name and five parameters verified.");
  } finally {
    Customer.findOne = originalFindOne;
    MessageLog.create = originalCreate;
    MessageLog.findByIdAndUpdate = originalUpdate;
    global.fetch = originalFetch;

    if (originalToken === undefined) delete process.env.WHATSAPP_ACCESS_TOKEN;
    else process.env.WHATSAPP_ACCESS_TOKEN = originalToken;

    if (originalPhoneId === undefined) delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    else process.env.WHATSAPP_PHONE_NUMBER_ID = originalPhoneId;
  }
});
