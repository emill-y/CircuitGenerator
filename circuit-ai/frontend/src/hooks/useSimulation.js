import { useState, useCallback } from "react";

const API = "http://localhost:3001/api";

export function useSimulation() {
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState(null);
  const [netlist, setNetlist] = useState("");

  const simulate = useCallback(async (circuit) => {
    setSimLoading(true);
    setSimError(null);
    try {
      const res = await fetch(`${API}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ circuit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSimResult(data);
      setNetlist(data.netlist);
      return data;
    } catch (err) {
      setSimError(err.message);
      return null;
    } finally {
      setSimLoading(false);
    }
  }, []);

  return { simResult, simLoading, simError, netlist, simulate };
}