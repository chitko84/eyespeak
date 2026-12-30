import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
// Twilio removed - using mock logs for demo mode
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mock Emergency Route (Demo Mode)
  app.post("/api/emergency", async (req, res) => {
    const { message } = req.body;
    console.log("🚨 [DEMO EMERGENCY ALERT]:", message || "User needs immediate assistance!");
    console.log("ℹ️ Note: This is a demo mode. In a production environment, this would send an SMS/Call.");
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    res.json({ 
      success: true, 
      mode: "demo",
      info: "Emergency logged to server console. No actual SMS sent."
    });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
