
import "dotenv/config";
import express from "express";
import cors from "cors";
import { generateScultaPipe } from "./ai.js";
import { createModel } from "./sculta.js";

const app = express();

// Allow the main website and all its Cloudflare preview URLs.
app.use(cors({
  origin: /^https:\/\/([a-z0-9-]+\.)?sculta-ai-creator\.pages\.dev$/,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));

app.use(express.json({ limit: "12kb" }));

// Backend health check
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    engine: "Sculta 0.4.7"
  });
});

// Generate and download 3D model
app.post("/api/generate", async (req, res) => {
  try {
    const prompt = req.body?.prompt;
    const format = req.body?.format ?? "glb";

    if (
      typeof prompt !== "string" ||
      prompt.trim().length < 5 ||
      prompt.length > 600
    ) {
      return res.status(400).json({
        error: "Describe your object in 5–600 characters."
      });
    }

    if (!["glb", "stl", "obj", "step"].includes(format)) {
      return res.status(400).json({
        error: "Choose GLB, STL, OBJ or STEP."
      });
    }

    if (
      !process.env.GEMINI_API_KEY ||
      process.env.GEMINI_API_KEY.includes("PASTE_")
    ) {
      return res.status(503).json({
        error: "Gemini API key is missing. Configure GEMINI_API_KEY in Render Environment."
      });
    }

    // Generate 3D modelling instructions
    const code = await generateScultaPipe(prompt.trim());

    // Create the 3D model
    const { bytes, observation } = await createModel(code, format);

    const mime = {
      glb: "model/gltf-binary",
      stl: "model/stl",
      obj: "text/plain; charset=utf-8",
      step: "application/step"
    }[format];

    res.setHeader("Content-Type", mime);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="sculta-model.${format}"`
    );
    res.setHeader("X-Sculta-Status", "validated");
    res.setHeader(
      "X-Sculta-Observation",
      encodeURIComponent(String(observation).slice(0, 500))
    );

    res.send(Buffer.from(bytes));

  } catch (error) {
    console.error("Generation error:", error);

    res.status(500).json({
      error:
        error?.message?.slice(0, 500) ||
        "Generation failed. Try a simpler object description."
    });
  }
});

// Start backend server
const port = Number(process.env.PORT || 5000);

app.listen(port, () => {
  console.log(`Sculta backend running on port ${port}`);
});
