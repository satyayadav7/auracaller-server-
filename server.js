const express = require("express");
const cors = require("cors");
const { AccessToken, RoomServiceClient } = require("livekit-server-sdk");

const app = express();
app.use(cors());
app.use(express.json());

const LIVEKIT_URL = process.env.LIVEKIT_URL || "";
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || "";
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || "";

// HTTP host URL RoomServiceClient ke liye (wss:// ko https:// mein badalta hai)
const LIVEKIT_HTTP_URL = LIVEKIT_URL.replace(/^wss:\/\//, "https://");

app.get("/", (req, res) => {
  res.json({
    ok: true,
    service: "AuraCaller Cloud Voice Server",
    livekitConfigured: Boolean(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET)
  });
});

// Android app is endpoint ko call karke LiveKit room aur token lega
app.post("/api/livekit-token", async (req, res) => {
  try {
    if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
      return res.status(500).json({
        error: "Render Environment mein LIVEKIT_URL, LIVEKIT_API_KEY ya LIVEKIT_API_SECRET missing hai."
      });
    }

    const {
      roomName = `aura-room-${Date.now()}`,
      participantName = "satya",
      mode = "translate", // "translate" ya "outbound_message"
      targetLanguage = "Bhojpuri",
      messageToDeliver = ""
    } = req.body;

    const roomMetadata = JSON.stringify({
      mode,
      targetLanguage,
      messageToDeliver
    });

    // Room create karke metadata set karein taaki AI agent ko language aur mode pata chal jaye
    const roomService = new RoomServiceClient(
      LIVEKIT_HTTP_URL,
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET
    );

    await roomService.createRoom({
      name: roomName,
      emptyTimeout: 300,
      maxParticipants: 4,
      metadata: roomMetadata
    });

    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: participantName,
      ttl: "30m",
      metadata: roomMetadata
    });

    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true
    });

    const jwt = await token.toJwt();

    res.json({
      url: LIVEKIT_URL,
      token: jwt,
      roomName,
      mode,
      targetLanguage
    });
  } catch (err) {
    console.error("Token generation error:", err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AuraCaller Server running on port ${PORT}`));
