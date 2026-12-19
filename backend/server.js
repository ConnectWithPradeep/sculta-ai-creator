import "dotenv/config";
import express from "express";
import cors from "cors";
import { generateScultaPipe } from "./ai.js";
import { createModel } from "./sculta.js";

const app = express();
app.use(cors({
  origin: [
    "https://549e540e.sculta-ai-creator.pages.dev",
    "https://9e5a1ee7.sculta-ai-creator.pages.dev"
  ]
}));
app.use(express.json({ limit: "12kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, engine: "Sculta 0.4.7" });
});

app.post("/api/generate", async (req, res) => {
  try {
    const prompt = req.body?.prompt;
    const format = req.body?.format ?? "glb";

    if (typeof prompt !== "string" || prompt.trim().length < 5 || prompt.length > 600) {
      return res.status(400).json({ error: "Describe your object in 5–600 characters." });
    }
    if (!["glb", "stl", "obj", "step"].includes(format)) {
      return res.status(400).json({ error: "Choose GLB, STL, OBJ or STEP." });
    }
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes("PASTE_")) {
      return res.status(503).json({ error: "Add your Gemini API key to backend/.env and restart the app." });
    }

    const code = await generateScultaPipe(prompt.trim());
    const { bytes, observation } = await createModel(code, format);

    const mime = {
      glb: "model/gltf-binary",
      stl: "model/stl",
      obj: "text/plain; charset=utf-8",
      step: "application/step"
    }[format];

    res.setHeader("Content-Type", mime);
    res.setHeader("Content-Disposition", `attachment; filename="sculta-model.${format}"`);
    res.setHeader("X-Sculta-Status", "validated");
    res.setHeader("X-Sculta-Observation", encodeURIComponent(String(observation).slice(0, 500)));
    res.send(Buffer.from(bytes));
  } catch (error) {
    console.error("Generation error:", error);
    res.status(500).json({
      error: error?.message?.slice(0, 500) || "Generation failed. Try a simpler object description."
    });
  }
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`Sculta backend ready at http://localhost:${port}`));
