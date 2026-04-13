import { useState, useRef, useCallback } from "react";
import { useCircuit } from "./hooks/useCircuit";
import { useSimulation } from "./hooks/useSimulation";
import { renderComponent, renderWire } from "./utils/circuitRenderer";
import {
  Zap, Download, Play, Loader2, ChevronRight,
  Cpu, FileText, AlertCircle, RotateCcw
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#00ff88", "#ff6b6b", "#ffd93d", "#6bcfff", "#c77dff"];

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [selectedComp, setSelectedComp] = useState(null);
  const [showNetlist, setShowNetlist] = useState(false);
  const [viewBox, setViewBox] = useState("0 0 800 600");
  const svgRef = useRef(null);

  const { circuit, setCircuit, loading, error, generate, exportSpice, exportFritzing } = useCircuit();
  const { simResult, simLoading, simError, netlist, simulate } = useSimulation();

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    const c = await generate(prompt, circuit);
    if (c) fitViewBox(c);
  };

  const fitViewBox = (c) => {
    if (!c?.components?.length) return;
    const xs = c.components.map((c) => c.x || 0);
    const ys = c.components.map((c) => c.y || 0);
    const minX = Math.min(...xs) - 80;
    const minY = Math.min(...ys) - 80;
    const maxX = Math.max(...xs) + 160;
    const maxY = Math.max(...ys) + 160;
    setViewBox(`${minX} ${minY} ${maxX - minX} ${maxY - minY}`);
  };

  const handleSimulate = () => circuit && simulate(circuit);

  const simChartData = simResult?.data?.slice(0, 500) || [];
  const simVars = simResult?.variables?.filter((v) => v !== "time" && v !== "Index").slice(0, 5) || [];

  const xKey = simResult?.variables?.[0] || "time";

  return (
    <div style={styles.app}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <Zap size={20} color="#00ff88" />
          <span style={styles.logoText}>Circuit<span style={{ color: "#00ff88" }}>AI</span></span>
        </div>
        <div style={styles.headerActions}>
          {circuit && (
            <>
              <button style={styles.iconBtn} onClick={exportSpice} title="Export SPICE">
                <FileText size={16} /> .cir
              </button>
              <button style={styles.iconBtn} onClick={exportFritzing} title="Export Fritzing">
                <Download size={16} /> .fz
              </button>
            </>
          )}
        </div>
      </header>

      {/* Prompt Bar */}
      <div style={styles.promptBar}>
        <div style={styles.promptInner}>
          <textarea
            style={styles.promptInput}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your circuit… e.g. 'A 555 timer in astable mode with 1kHz output driving an LED'"
            rows={2}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleGenerate())}
          />
          <div style={styles.promptActions}>
            <button
              style={{ ...styles.btn, ...(loading ? styles.btnDisabled : {}) }}
              onClick={handleGenerate}
              disabled={loading}
            >
              {loading ? <Loader2 size={16} style={styles.spin} /> : <ChevronRight size={16} />}
              {loading ? "Generating…" : "Generate"}
            </button>
            {circuit && (
              <button
                style={{ ...styles.btn, ...styles.btnSim, ...(simLoading ? styles.btnDisabled : {}) }}
                onClick={handleSimulate}
                disabled={simLoading}
              >
                {simLoading ? <Loader2 size={16} style={styles.spin} /> : <Play size={16} />}
                Simulate
              </button>
            )}
          </div>
        </div>
        {(error || simError) && (
          <div style={styles.errorBar}>
            <AlertCircle size={14} /> {error || simError}
          </div>
        )}
      </div>

      {/* Main Layout */}
      <div style={styles.main}>
        {/* Schematic Canvas */}
        <div style={styles.canvasWrap}>
          {!circuit && !loading && (
            <div style={styles.emptyState}>
              <Cpu size={48} color="#333" />
              <p style={styles.emptyText}>Describe a circuit above to get started</p>
              <p style={styles.emptyExamples}>
                Try: "BJT amplifier" · "RC low pass filter" · "H-bridge motor driver"
              </p>
            </div>
          )}
          {circuit && (
            <>
              <div style={styles.canvasTitle}>{circuit.title}</div>
              <svg
                ref={svgRef}
                viewBox={viewBox}
                style={styles.svg}
                onClick={(e) => {
                  const g = e.target.closest(".component");
                  if (g) {
                    const id = g.getAttribute("data-id");
                    const comp = circuit.components.find((c) => c.id === id);
                    setSelectedComp(comp);
                  } else {
                    setSelectedComp(null);
                  }
                }}
                dangerouslySetInnerHTML={{
                  __html: `
                  <style>
                    .component { cursor: pointer; color: #ccc; transition: color 0.15s; }
                    .component:hover { color: #00ff88; }
                    .comp-id { font-size: 11px; fill: #888; font-family: monospace; }
                    .comp-value { font-size: 10px; fill: #555; font-family: monospace; }
                  </style>
                  ${(circuit.wires || []).map(renderWire).join("")}
                  ${circuit.components.map(renderComponent).join("")}
                `,
                }}
              />
            </>
          )}
        </div>

        {/* Right Panel */}
        <div style={styles.rightPanel}>
          {/* Component Inspector */}
          {selectedComp && (
            <div style={styles.inspector}>
              <div style={styles.inspectorTitle}>Inspector</div>
              <table style={styles.inspectorTable}>
                {Object.entries(selectedComp).map(([k, v]) => (
                  <tr key={k}>
                    <td style={styles.inspKey}>{k}</td>
                    <td style={styles.inspVal}>
                      {Array.isArray(v) ? v.join(", ") : String(v)}
                    </td>
                  </tr>
                ))}
              </table>
            </div>
          )}

          {/* Simulation Output */}
          {simResult && (
            <div style={styles.simPanel}>
              <div style={styles.inspectorTitle}>Simulation Results</div>
              {simChartData.length > 0 && simVars.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={simChartData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                    <XAxis
                      dataKey={xKey}
                      tick={{ fontSize: 9, fill: "#666" }}
                      tickFormatter={(v) => v.toExponential(1)}
                    />
                    <YAxis tick={{ fontSize: 9, fill: "#666" }} />
                    <Tooltip
                      contentStyle={{ background: "#111", border: "1px solid #333", fontSize: 11 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                    {simVars.map((v, i) => (
                      <Line
                        key={v}
                        type="monotone"
                        dataKey={v}
                        stroke={COLORS[i % COLORS.length]}
                        dot={false}
                        strokeWidth={1.5}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ color: "#555", fontSize: 12, padding: "8px 0" }}>
                  Operating point computed. No time-domain data to plot.
                </div>
              )}
              <button
                style={{ ...styles.iconBtn, marginTop: 8 }}
                onClick={() => setShowNetlist((v) => !v)}
              >
                <FileText size={12} /> {showNetlist ? "Hide" : "Show"} Netlist
              </button>
              {showNetlist && (
                <pre style={styles.netlistPre}>{netlist}</pre>
              )}
            </div>
          )}

          {/* Component List */}
          {circuit && (
            <div style={styles.compList}>
              <div style={styles.inspectorTitle}>Components ({circuit.components.length})</div>
              {circuit.components.map((c) => (
                <div
                  key={c.id}
                  style={{
                    ...styles.compItem,
                    ...(selectedComp?.id === c.id ? styles.compItemActive : {}),
                  }}
                  onClick={() => setSelectedComp(c)}
                >
                  <span style={styles.compItemId}>{c.id}</span>
                  <span style={styles.compItemType}>{c.type}</span>
                  <span style={styles.compItemVal}>{c.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Styles ── */
const styles = {
  app: {
    background: "#0a0a0a",
    color: "#ccc",
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    fontFamily: "'IBM Plex Mono', 'Fira Code', monospace",
    fontSize: 13,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 20px",
    borderBottom: "1px solid #1a1a1a",
    background: "#080808",
  },
  logo: { display: "flex", alignItems: "center", gap: 8 },
  logoText: { fontSize: 16, fontWeight: 700, color: "#eee", letterSpacing: "-0.5px" },
  headerActions: { display: "flex", gap: 8 },
  promptBar: { padding: "12px 20px", borderBottom: "1px solid #1a1a1a", background: "#090909" },
  promptInner: { display: "flex", gap: 10, alignItems: "flex-start" },
  promptInput: {
    flex: 1,
    background: "#111",
    border: "1px solid #222",
    borderRadius: 6,
    color: "#ddd",
    padding: "8px 12px",
    fontFamily: "inherit",
    fontSize: 13,
    resize: "none",
    outline: "none",
    lineHeight: 1.5,
  },
  promptActions: { display: "flex", flexDirection: "column", gap: 6 },
  btn: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "#00ff88",
    color: "#000",
    border: "none",
    borderRadius: 5,
    padding: "8px 14px",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: 12,
    fontWeight: 700,
    whiteSpace: "nowrap",
  },
  btnSim: { background: "#1a4aff", color: "#fff" },
  btnDisabled: { opacity: 0.5, cursor: "not-allowed" },
  iconBtn: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    background: "#181818",
    color: "#888",
    border: "1px solid #222",
    borderRadius: 5,
    padding: "5px 10px",
    cursor: "pointer",
    fontFamily: "inherit",
    fontSize: 11,
  },
  errorBar: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    color: "#ff6b6b",
    fontSize: 12,
    marginTop: 8,
  },
  main: { display: "flex", flex: 1, overflow: "hidden" },
  canvasWrap: {
    flex: 1,
    position: "relative",
    background: "#0d0d0d",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  },
  canvasTitle: {
    position: "absolute",
    top: 12,
    left: 16,
    fontSize: 11,
    color: "#444",
    letterSpacing: "0.05em",
  },
  svg: { width: "100%", height: "100%", flex: 1 },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 12,
    opacity: 0.5,
  },
  emptyText: { fontSize: 14, color: "#555", margin: 0 },
  emptyExamples: { fontSize: 11, color: "#333", margin: 0 },
  rightPanel: {
    width: 280,
    borderLeft: "1px solid #181818",
    background: "#080808",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
  },
  inspector: { padding: 12, borderBottom: "1px solid #141414" },
  inspectorTitle: { fontSize: 10, color: "#444", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 },
  inspectorTable: { width: "100%", borderCollapse: "collapse" },
  inspKey: { color: "#555", fontSize: 11, paddingRight: 8, verticalAlign: "top", width: "35%" },
  inspVal: { color: "#aaa", fontSize: 11, wordBreak: "break-all" },
  simPanel: { padding: 12, borderBottom: "1px solid #141414" },
  netlistPre: {
    background: "#0f0f0f",
    border: "1px solid #1a1a1a",
    borderRadius: 4,
    padding: 8,
    fontSize: 9,
    color: "#555",
    overflow: "auto",
    maxHeight: 200,
    marginTop: 8,
  },
  compList: { padding: 12, flex: 1 },
  compItem: {
    display: "flex",
    gap: 8,
    alignItems: "center",
    padding: "5px 6px",
    borderRadius: 4,
    cursor: "pointer",
    marginBottom: 2,
  },
  compItemActive: { background: "#0f1f18" },
  compItemId: { color: "#00ff88", fontSize: 11, width: 32, flexShrink: 0, fontWeight: 700 },
  compItemType: { color: "#555", fontSize: 10, flex: 1 },
  compItemVal: { color: "#666", fontSize: 10 },
  spin: { animation: "spin 1s linear infinite" },
};