
const test = require("node:test");
const assert = require("node:assert/strict");

const Customer = require("../../models/Customer");
const MessageLog = require("../../models/MessageLog");
const {
  sendCustomerOrderConfirmation
} = require("./whatsapp.service");

test("Rejects customer without WhatsApp consent", async () => {
  const originalFindOne = Customer.findOne;
  const originalCreate = MessageLog.create;

  try {
    Customer.findOne = async () => ({
      _id: "customer123",
      businessId: "business123",
      name: "Test Customer",
      phone: "94770000000",
      consentWhatsApp: false
    });

    MessageLog.create = async () => {
      throw new Error("Message log should not be created");
    };

    await assert.rejects(
      sendCustomerOrderConfirmation({
        businessId: "business123",
        customerId: "customer123",
        orderNumber: "TEST-001",
        deliveryDate: "Dec 13, 2026"
      }),
      /Customer has not given WhatsApp consent/
    );

    console.log("PASS: Customer without consent was rejected.");
  } finally {
    Customer.findOne = originalFindOne;
    MessageLog.create = originalCreate;
  }
});

test("Rejects customer belonging to another business", async () => {
  const originalFindOne = Customer.findOne;

  try {
    Customer.findOne = async () => null;

    await assert.rejects(
      sendCustomerOrderConfirmation({
        businessId: "business123",
        customerId: "otherCustomer",
        orderNumber: "TEST-002",
        deliveryDate: "Dec 13, 2026"
      }),
      /Customer not found for this business/
    );

    console.log("PASS: Customer from another business was rejected.");
  } finally {
    Customer.findOne = originalFindOne;
  }
});
