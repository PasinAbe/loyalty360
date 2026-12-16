const dns = require("node:dns");
dns.setDefaultResultOrder("ipv4first");
require("dotenv").config();

const {
  sendOrderConfirmation
} = require("./whatsapp.service");

async function testWhatsApp() {
  try {
    const result = await sendOrderConfirmation(
      process.env.WHATSAPP_TEST_RECIPIENT,
      "John Doe",
      "123456",
      "Dec 11, 2026"
    );

    console.log("WhatsApp message sent successfully!");
    console.log("Message ID:", result.messages?.[0]?.id);
  } catch (error) {
    console.error("WhatsApp test failed:", error.message);
  }
}

testWhatsApp();
