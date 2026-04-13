import { Router } from "express";
import { askClaude } from "../lib/claudeClient.js";

const router = Router();

const SYSTEM_PROMPT = `You are an expert electronics engineer and circuit designer.
Your job is to take a natural language description of an electronic circuit and return ONLY valid JSON — no markdown, no explanation, just raw JSON.

The JSON schema you must return:
{
  "title": "string — short circuit name",
  "description": "string — what it does",
  "components": [
    {
      "id": "string — SPICE-style ID e.g. R1, C1, Q1, V1",
      "type": "resistor|capacitor|inductor|vsource|isource|diode|led|npn|pnp|nmos|pmos|opamp",
      "value": "string — e.g. 1k, 100n, 5V",
      "model": "string — optional SPICE model name",
      "nodes": ["array of node names, use '0' for ground"],
      "label": "human readable label",
      "x": number (schematic X position, auto-assign on a grid),
      "y": number (schematic Y position)
    }
  ],
  "models": ["optional array of .model SPICE lines"],
  "analyses": [
    {
      "type": "tran|dc|ac|op",
      "step": "string",
      "stop": "string",
      "start": "string or number",
      "source": "string",
      "points": number,
      "variation": "dec|oct|lin"
    }
  ],
  "wires": [
    { "from": "nodeId", "to": "nodeId", "points": [[x1,y1],[x2,y2]] }
  ]
}

Rules:
- Node "0" is always ground.
- Every component must have unique ID.
- For a voltage source connected between a node and ground: nodes: ["n1", "0"]
- Always include at least one analysis.
- Place components on a 100px grid for schematic layout (x, y).
- Return ONLY the JSON object, nothing else.`;

router.post("/", async (req, res) => {
  try {
    const { prompt, existingCircuit } = req.body;
    if (!prompt) return res.status(400).json({ error: "prompt required" });

    const userPrompt = existingCircuit
      ? `Existing circuit: ${JSON.stringify(existingCircuit)}\n\nModification request: ${prompt}`
      : prompt;

    const circuit = await askClaude(SYSTEM_PROMPT, userPrompt);
    res.json({ circuit });
  } catch (err) {
    console.error("Generate error:", err);
    res.status(500).json({ error: err.message || "Generation failed" });
  }
});

export default router;