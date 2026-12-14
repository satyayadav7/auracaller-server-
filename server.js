const express = require("express");
const cors = require("cors");
const { Vonage } = require("@vonage/server-sdk");

const app = express();
app.use(cors());
app.use(express.json());

// Render Environment Variables se values aayengi
const vonage = new Vonage({
  apiKey: process.env.VONAGE_API_KEY || "12fc5dd9",
  apiSecret: process.env.VONAGE_API_SECRET || "dLpBK5NPascysMav",
  applicationId: process.env.VONAGE_APPLICATION_ID,
  privateKey: Buffer.from(process.env.VONAGE_PRIVATE_KEY || "", "utf-8")
});

app.get("/", (req, res) => {
  res.send("AuraCaller Vonage Voice Bridge is Live!");
});

// Outbound SIM Call with Aura AI Voice
app.post("/api/silent-call", async (req, res) => {
  try {
    const { toName, toNumber, message, voiceScript } = req.body;
    // Indian number ko 91 format mein clean karein (bina + ke)
    let cleanNumber = String(toNumber).replace(/\D/g, "");
    if (cleanNumber.length === 10) cleanNumber = "91" + cleanNumber;

    const textToSpeak =
      voiceScript ||
      `Namaste ${toName || ""}! Main Satya ki AI assistant Aura bol rahi hoon. Unhone kaha hai ki ${message}.`;

    const response = await vonage.voice.createOutboundCall({
      to: [{ type: "phone", number: cleanNumber }],
      from: { type: "phone", number: process.env.VONAGE_FROM_NUMBER || "919876543210" },
      ncco: [
        {
          action: "talk",
          text: textToSpeak,
          language: "hi-IN",
          style: 0
        }
      ]
    });

    console.log("Vonage Call Triggered:", response);
    res.json({ status: "calling", uuid: response.uuid, deliveredTo: cleanNumber });
  } catch (err) {
    console.error("Vonage Error:", err);
    res.status(500).json({ status: "error", message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AuraCaller Server running on port ${PORT}`));
