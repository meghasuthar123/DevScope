import React, { useEffect, useState } from "react";
import { Chart } from "react-google-charts";
import axios from "axios";
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8080";
export const options = {};

export function Sankey(props) {
  const { height, width, appId, useWeight } = props;
  const [flowData, setFlowData] = useState(null);
  const [chartData, setChartData] = useState([["From", "To", "Weight"]]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.post(
          `${API_BASE}/funcn-cycle/get-func-cycle`,
          {
            appId: appId,
          }
        );
        setFlowData(data);
      } catch (error) {
        console.log(error);
      }
    })();
  }, []);

  useEffect(() => {
    // inside useEffect that depends on flowData
    if (!flowData || !Array.isArray(flowData)) return;

    let newChartData = [["From", "To", "Weight"]];
    let flowMap = new Map();
    let fromCount = new Map();

    flowData.forEach((item) => {
      // defensive: ensure item has parent/name
      const parent = (item.parent || "").toString();
      const name = (item.name || "").toString();

      let from = parent.split(".").slice(-1)[0] || "None";
      let to = name.split(".").slice(-1)[0] || "None";

      if (from.startsWith("None")) return;
      if (from === to) return;

      // limit outgoing arcs per node (your original guard)
      if (fromCount.has(from)) {
        if (fromCount.get(from) > 5) return;
        fromCount.set(from, fromCount.get(from) + 1);
      } else {
        fromCount.set(from, 1);
      }

      // compute weight number (either count or duration)
      let weight = 1;
      if (useWeight === true) {
        const s = Number(item.start_time);
        const e = Number(item.end_time);
        if (!Number.isFinite(s) || !Number.isFinite(e)) {
          // fallback: treat as single edge
          weight = 1;
        } else {
          weight = (e - s) / 1e9; // seconds
          if (!Number.isFinite(weight) || weight <= 0) weight = 1;
        }
      }

      // use a string key for map to avoid array-key pitfalls
      const mapKey = `${from}|||${to}`;
      flowMap.set(mapKey, (flowMap.get(mapKey) || 0) + Number(weight));
    });

    // build chart rows
    for (const [key, value] of flowMap.entries()) {
      const [from, to] = key.split("|||");
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        console.warn("Skipping non-numeric flow value", key, value);
        continue;
      }
      newChartData.push([from, to, numeric]);
    }

    setChartData(
      newChartData.length > 1 ? newChartData : [["From", "To", "Weight"]]
    );
  }, [flowData]);

  return (
    <div style={{ background: "white" }}>
      <Chart
        chartType="Sankey"
        width={width}
        height={height}
        data={chartData}
        options={options}
      />
    </div>
  );
}
