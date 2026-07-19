const https = require('https');
const apiKey = process.env.GEMINI_API_KEY || "AQ.Ab8RN6Ibg8BKtv81rmpahk8jB_5CHRduAp2qXU3Wc__mlOqC6A";

const modelsToTest = [
  "gemini-1.5-flash",
  "gemini-1.5-flash-latest",
  "gemini-pro",
  "gemini-1.0-pro"
];

async function testModels() {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await res.json();
    console.log("Available models:");
    if (data.models) {
      data.models.forEach(m => console.log(m.name));
    } else {
      console.log(data);
    }
  } catch (e) {
    console.error(`[ERROR]:`, e.message);
  }
}

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; // Handle SSL issues locally
testModels();
