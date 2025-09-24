// src/components/Graphs/LineChart.jsx
import React, { useEffect, useState } from "react";
import { Chart } from "react-google-charts";
import axios from "axios";

export const options = {
  title: "Error Frequencies by Time",
  curveType: "function",
  pointSize: 6,
};

export function LineChart({
  height = "350px",
  width = "100%",
  appId,
  functionId,
}) {
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8080";
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.post(
          `${API_BASE}/exception-throw/all-func-exception`,
          { appId, functionId }
        );
        const raw = Array.isArray(res.data) ? res.data : [];

        // raw items: { functionId, exceptionClass, timestamps: [...] }
        if (raw.length === 0) {
          setChartData(null);
          return;
        }

        // Build header: ["Time", "ExceptionA", "ExceptionB", ...]
        const exceptionNames = raw.map((r) => r.exceptionClass || "unknown");
        const header = ["Time", ...exceptionNames];

        // Combine timestamps into time buckets (20min as original)
        const allTimes = raw
          .flatMap((r) =>
            Array.isArray(r.timestamps)
              ? r.timestamps.map((t) => Number(t))
              : []
          )
          .filter((t) => Number.isFinite(t) && t > 0);

        if (allTimes.length === 0) {
          setChartData(null);
          return;
        }

        const min = Math.min(...allTimes);
        const max = Math.max(...allTimes);
        const bucketMs = 1000 * 60 * 20; // 20 minutes
        // ... then use Number(ts) when computing index

        const buckets = [];
        for (let t = min; t <= max; t += bucketMs) buckets.push(t);

        // initialize rows: first row header, then one row per bucket
        const rows = [header];
        for (let i = 0; i < buckets.length; i++) {
          const label = new Date(buckets[i]).toLocaleTimeString();
          const row = [label, ...exceptionNames.map(() => 0)];
          rows.push(row);
        }

        // Fill counts
        for (let ei = 0; ei < raw.length; ei++) {
          const times = raw[ei].timestamps || [];
          for (const ts of times) {
            const idx = Math.floor((Number(ts) - min) / bucketMs);
            const rowIndex = Math.min(Math.max(1 + idx, 1), rows.length - 1);
            rows[rowIndex][1 + ei] = (rows[rowIndex][1 + ei] || 0) + 1;
          }
        }

        setChartData(rows);
      } catch (err) {
        console.error("LineChart load error:", err);
        setChartData(null);
      }
    })();
  }, [appId, functionId]);

  if (!chartData) {
    return (
      <div className="mt-12 text-red-400 font-extrabold">
        No exception calls history
      </div>
    );
  }

  return (
    <Chart
      chartType="Line"
      width={width}
      height={height}
      data={chartData}
      options={options}
    />
  );
}
