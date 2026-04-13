import { Router } from "express";
import { buildSpiceNetlist } from "../lib/spiceBuilder.js";
import { generateFritzingXML } from "../lib/fritzingExport.js";

const router = Router();

router.post("/spice", (req, res) => {
  const { circuit } = req.body;
  const netlist = buildSpiceNetlist(circuit, circuit.title);
  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Content-Disposition", `attachment; filename="${circuit.title || "circuit"}.cir"`);
  res.send(netlist);
});

router.post("/fritzing", (req, res) => {
  const { circuit } = req.body;
  const xml = generateFritzingXML(circuit);
  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Content-Disposition", `attachment; filename="${circuit.title || "circuit"}.fz"`);
  res.send(xml);
});

export default router;