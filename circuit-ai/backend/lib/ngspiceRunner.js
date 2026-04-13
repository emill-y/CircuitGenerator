import { spawn } from "child_process";
import { writeFile, readFile, unlink } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { v4 as uuidv4 } from "uuid";

/**
 * Runs a SPICE netlist through NGSpice and returns parsed output.
 * Requires ngspice to be installed: `sudo apt install ngspice` or `brew install ngspice`
 */
export async function runNgspice(netlist) {
  const id = uuidv4();
  const netlistPath = join(tmpdir(), `circuit_${id}.cir`);
  const outputPath = join(tmpdir(), `circuit_${id}.out`);

  // Inject .print statements for all analysis types
  const enhancedNetlist = injectPrintStatements(netlist);

  await writeFile(netlistPath, enhancedNetlist);

  return new Promise((resolve, reject) => {
    // NGSpice batch mode: -b = batch, -o = output file
    const ngspice = spawn("ngspice", ["-b", "-o", outputPath, netlistPath]);

    let stderr = "";
    ngspice.stderr.on("data", (d) => (stderr += d.toString()));

    ngspice.on("close", async (code) => {
      try {
        const output = await readFile(outputPath, "utf8").catch(() => "");
        const parsed = parseNgspiceOutput(output);

        // Cleanup
        await unlink(netlistPath).catch(() => {});
        await unlink(outputPath).catch(() => {});

        if (code !== 0 && !parsed.data.length) {
          reject({ error: "NGSpice failed", stderr, code });
        } else {
          resolve({ ...parsed, stderr: stderr.trim() });
        }
      } catch (err) {
        reject(err);
      }
    });
  });
}

function injectPrintStatements(netlist) {
  const lines = netlist.split("\n");
  const prints = [];

  // Find .tran → add print v(*) i(*)
  if (lines.some((l) => l.trim().startsWith(".tran"))) {
    prints.push(".print tran v(*) i(*)");
  }
  if (lines.some((l) => l.trim().startsWith(".dc"))) {
    prints.push(".print dc v(*) i(*)");
  }
  if (lines.some((l) => l.trim().startsWith(".ac"))) {
    prints.push(".print ac vdb(*) vp(*)");
  }

  // Insert before .end
  const endIdx = lines.findLastIndex((l) => l.trim().toLowerCase() === ".end");
  if (endIdx !== -1) {
    lines.splice(endIdx, 0, ...prints);
  }

  return lines.join("\n");
}

function parseNgspiceOutput(raw) {
  const lines = raw.split("\n");
  const data = [];
  const variables = [];
  let inData = false;
  let headers = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Header row detection (time/frequency + variable names)
    if (trimmed.startsWith("Index") || trimmed.match(/^\s*time\s+v\(/i)) {
      headers = trimmed.split(/\s+/).filter(Boolean);
      variables.push(...headers.slice(1));
      inData = true;
      continue;
    }

    if (inData) {
      const cols = trimmed.split(/\s+/).filter(Boolean);
      if (cols.length === headers.length && !isNaN(cols[0])) {
        const row = {};
        headers.forEach((h, i) => (row[h] = parseFloat(cols[i])));
        data.push(row);
      } else if (cols[0] === "----" || trimmed.startsWith("No.")) {
        inData = false;
      }
    }
  }

  return { variables, data, raw };
}