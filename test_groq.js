const https = require('https');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; // Handle SSL issues locally

async function testGroq() {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: {
        "Authorization": "Bearer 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"
      }
    });
    const data = await res.json();
    console.log("Available models:");
    if (data.data) {
      data.data.forEach(m => console.log(m.id));
    } else {
      console.log(data);
    }
  } catch (e) {
    console.error(e);
  }
}

testGroq();
