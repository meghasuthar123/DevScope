// FunctionCard.jsx (full suggested component, replace your current)
import React from "react";
import { LineChart } from "../Graphs/LineChart";

function NameParse(functionName) {
  if (!functionName) return "unknown";
  try {
    const s = String(functionName);
    const part = s.split(" ")[1] || s;
    return part.split("(")[0];
  } catch {
    return "unknown";
  }
}

export default function FunctionCard({
  appId,
  functionName,
  executionCount,
  executionTime,
}) {
  const parsed = NameParse(functionName);

  return (
    <div className="bg-gray-800 text-white rounded-xl shadow-md p-6 w-full flex flex-col">
      <div className="mb-4">
        <div className="text-orange-400 text-lg font-extrabold">{parsed}</div>
      </div>

      <dl className="grid grid-cols-1 gap-6">
        <div className="text-center">
          <dt className="mb-2 text-4xl font-extrabold">
            {executionTime ?? "--"}
          </dt>
          <dd className="text-gray-400">Execution Time</dd>
        </div>

        <div className="text-center">
          <dt className="mb-2 text-3xl font-extrabold">
            {executionCount ?? "0"}
          </dt>
          <dd className="text-gray-400">Function Calls</dd>
        </div>

        <div className="text-center">
          <dt className="mb-2 text-3xl font-extrabold">--</dt>
          <dd className="text-gray-400">Memory Consumption</dd>
        </div>
      </dl>

      {/* Chart container: fixed height so it doesn't blow up the card */}
      <div className="mt-6" style={{ minHeight: 160, maxHeight: 260 }}>
        <LineChart height="200px" appId={appId} functionId={functionName} />
      </div>
    </div>
  );
}
