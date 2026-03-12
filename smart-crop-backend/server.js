// server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import multer from "multer";
import OpenAI from "openai";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// temporary storage for uploaded images
const upload = multer({ storage: multer.memoryStorage() });

// ----------------- ROUTE 1: MARKET DATA -----------------
app.get("/market", (req, res) => {
  const marketData = [
    { crop: "Tomato", price: 35, market: "Coimbatore" },
    { crop: "Wheat", price: 22, market: "Erode" },
    { crop: "Rice", price: 40, market: "Salem" },
    { crop: "Maize", price: 28, market: "Namakkal" },
  ];
  res.json(marketData);
});

// ----------------- ROUTE 2: CHATBOT -----------------
async function askOpenAI(systemPrompt, userMessage) {
  const resp = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    max_tokens: 350,
  });
  return resp.choices[0].message.content;
}

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "No message" });

    const lower = message.toLowerCase();

    // Example: handle quick market request
    if (lower.includes("price") || lower.includes("market")) {
      const marketData = [
        { crop: "Tomato", price: 35, market: "Coimbatore" },
        { crop: "Wheat", price: 22, market: "Erode" },
      ];
      return res.json({
        reply:
          "Latest prices: " +
          marketData
            .map((m) => `${m.crop}: ₹${m.price} (${m.market})`)
            .join(" | "),
      });
    }

    // Example: handle quick weather request
    if (lower.includes("weather")) {
      const city = "Coimbatore";
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
        city
      )}&units=metric&appid=${process.env.OPENWEATHER_KEY}`;
      const wresp = await fetch(weatherUrl);
      const wjson = await wresp.json();
      if (wjson?.main) {
        return res.json({
          reply: `Today in ${city}: ${wjson.weather[0].description}, ${wjson.main.temp}°C`,
        });
      }
    }

    // default: use AI
    const systemPrompt = `
You are KrishiBot, a helpful Smart Crop Advisory assistant. 
Give concise, actionable farming advice for Indian farmers.
Prefer step-by-step tips and ask clarifying questions if needed.
    `;
    const reply = await askOpenAI(systemPrompt, message);
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ reply: "Sorry, something went wrong on the server." });
  }
});

// ----------------- ROUTE 3: IMAGE UPLOAD -----------------
app.post("/upload-image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    // TODO: connect to ML model
    res.json({
      result:
        "Possible early blight detected. Recommend fungicide spray and remove infected leaves.",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Upload failed" });
  }
});

// ----------------- HEALTH CHECK -----------------
app.get("/", (req, res) =>
  res.send("✅ Smart Crop Backend with Market + Chatbot is running!")
);

// ----------------- START SERVER -----------------
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);

