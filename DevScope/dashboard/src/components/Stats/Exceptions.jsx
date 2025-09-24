// src/components/Stats/Exceptions.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import { NewBarChart } from "../Graphs/NewBarChart.jsx";

export default function Exceptions({ appId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState();
  const [exceptions, setExceptions] = useState([]);

  // Vite env base URL
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8080";

  useEffect(() => {
    if (!appId) {
      setError("Missing appId");
      setLoading(false);
      return;
    }

    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(undefined);

        // call backend route that returns all exceptions for this app
        const res = await axios.post(
          `${API_BASE}/exception-throw/all-func-all-exception`,
          {
            appId,
          }
        );

        // res.data is expected to be array of objects like:
        // { functionId: "foo", exceptionClass: "NullPointerException", timestamps: [...] }
        const raw = Array.isArray(res.data) ? res.data : [];

        // Normalize to the data shape NewBarChart expects.
        // Example normalization: group by exceptionClass and count occurrences
        const grouped = {};
        raw.forEach((r) => {
          const key = `${r.functionId || "unknown"}:${
            r.exceptionClass || "unknown"
          }`;
          const count = Array.isArray(r.timestamps) ? r.timestamps.length : 1;
          // store label and value for chart
          grouped[key] = (grouped[key] || 0) + count;
        });

        const chartData = Object.keys(grouped).map((k) => {
          const [functionId, exceptionClass] = k.split(":");
          return {
            label: `${functionId} → ${exceptionClass}`,
            value: grouped[k],
            // keep raw items for drill-down if needed:
            raw: raw.filter((x) => `${x.functionId}:${x.exceptionClass}` === k),
          };
        });

        if (mounted) {
          setExceptions(chartData);
          setLoading(false);
        }
      } catch (err) {
        console.error("Load exceptions error:", err);
        if (mounted) {
          setError(
            err.response?.data || err.message || "Failed to load exceptions"
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [appId, API_BASE]);

  return (
    <div className="p-4 mx-auto container max-w-7xl" style={{ marginTop: 82 }}>
      <h2 className="text-2xl font-bold mb-4 text-white">Exceptions</h2>

      {loading && <div className="text-gray-300">Loading exceptions…</div>}
      {error && <div className="text-red-400">Error: {String(error)}</div>}

      {!loading && !error && exceptions.length === 0 && (
        <div className="text-gray-300">
          No exceptions recorded for this app.
        </div>
      )}

      {!loading && !error && exceptions.length > 0 && (
        <div className="w-full">
          {/* Adjust props to match NewBarChart signature */}
          <NewBarChart
            data={exceptions} // {label, value, raw}
            height="600px"
            width="100%"
            // optionally pass callbacks: onBarClick={(d)=>...}
          />
        </div>
      )}
    </div>
  );
}
