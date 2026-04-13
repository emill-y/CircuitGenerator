import { useState, useCallback } from "react";

const API = "http://localhost:3001/api";

export function useCircuit() {
  const [circuit, setCircuit] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generate = useCallback(async (prompt, existingCircuit = null) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, existingCircuit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCircuit(data.circuit);
      return data.circuit;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const exportSpice = useCallback(async () => {
    if (!circuit) return;
    const res = await fetch(`${API}/export/spice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ circuit }),
    });
    const text = await res.text();
    downloadFile(text, `${circuit.title || "circuit"}.cir`, "text/plain");
  }, [circuit]);

  const exportFritzing = useCallback(async () => {
    if (!circuit) return;
    const res = await fetch(`${API}/export/fritzing`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ circuit }),
    });
    const text = await res.text();
    downloadFile(text, `${circuit.title || "circuit"}.fz`, "application/xml");
  }, [circuit]);

  return { circuit, setCircuit, loading, error, generate, exportSpice, exportFritzing };
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}