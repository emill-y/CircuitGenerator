import { Router } from "express";
import { buildSpiceNetlist } from "../lib/spiceBuilder.js";
import { runNgspice } from "../lib/ngspiceRunner.js";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { circuit } = req.body;
    if (!circuit) return res.status(400).json({ error: "circuit JSON required" });

    const netlist = buildSpiceNetlist(circuit, circuit.title);
    const result = await runNgspice(netlist);

    res.json({ netlist, ...result });
  } catch (err) {
    console.error("Simulate error:", err);
    res.status(500).json({ error: err.message || "Simulation failed", details: err });
  }
});

export default router;