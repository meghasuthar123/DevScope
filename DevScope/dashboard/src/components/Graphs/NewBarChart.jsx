// src/components/Graphs/NewBarChart.jsx
import React, { useEffect, useState } from "react";
import { Chart } from "react-google-charts";
import axios from "axios";

export const options = {
  chartArea: { width: "60%" },
  legend: { position: "none" },
  hAxis: { title: "Frequency", minValue: 0 },
  vAxis: { title: "Exception" },
  bar: { groupWidth: "60%" },
};

export function NewBarChart({ height = "500px", width = "100%", appId }) {
  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8080";
  const [chartData, setChartData] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.post(
          `${API_BASE}/exception-throw/all-func-all-exception`,
          { appId }
        );
        const raw = Array.isArray(res.data) ? res.data : [];

        // frequency map keyed by functionId + exceptionClass
        const freq = new Map();
        raw.forEach((r) => {
          const fn = r.functionId || "unknown";
          const ex = r.exceptionClass || r.exceptionName || "unknown";
          const key = `${fn} → ${ex}`;
          const count = Array.isArray(r.timestamps)
            ? r.timestamps.length
            : Number(r.count || 0);
          const numericCount = Number(count) || 0;
          freq.set(key, (freq.get(key) || 0) + numericCount);
        });

        // build rows for Google Charts
        const rows = [["Exception", "Frequency", { role: "style" }]];
        let i = 0;
        for (const [label, value] of freq) {
          const n = Number(value) || 0;
          rows.push([
            label,
            n,
            i % 2 === 0 ? "color: #c0392b" : "color: #2980b9",
          ]);
          i++;
        }
        setChartData(rows.length > 1 ? rows : null);
      } catch (err) {
        console.error("NewBarChart load error:", err);
        setChartData(null);
      }
    })();
  }, [appId, API_BASE]);

  if (!chartData) {
    return (
      <div className="text-gray-400">No exceptions recorded for this app.</div>
    );
  }

  return (
    <Chart
      chartType="ColumnChart"
      width={width}
      height={height}
      data={chartData}
      options={options}
    />
  );
}
