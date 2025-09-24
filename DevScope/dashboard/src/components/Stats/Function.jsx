import React, { useState, useEffect } from "react";
import FunctionCard from "./FunctionCard.jsx";
import axios from "axios";
const API_BASE = import.meta.env.VITE_API_BASE;
function TimeFormat(rawTime) {
  // rawTime assumed to be in **nanoseconds** (adjust if your backend uses ms)
  const ms = Number(rawTime) / 1_000_000; // convert ns -> ms
  if (Number.isNaN(ms)) return "0 ms";

  if (ms < 1000) {
    return ms.toFixed(2) + " ms";
  }

  const sec = ms / 1000;
  if (sec < 1000) {
    return sec.toFixed(2) + " s";
  }

  const kilo = sec / 1000;
  if (kilo < 1000) {
    return kilo.toFixed(2) + "K s";
  }

  const mega = kilo / 1000;
  return mega.toFixed(2) + "M s";
}

function NumFormat(count) {
  const n = Number(count);
  if (Number.isNaN(n)) return "0";

  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(2) + "B+";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M+";
  if (n >= 1_000) return (n / 1_000).toFixed(2) + "K+";
  return n;
}

function Function(props) {
  const { appId } = props;
  const [functionData, setFunctionData] = useState([]);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        // Use env-configured base (falls back to localhost)
        const API_BASE = import.meta.env.VITE_API_BASE;

        // POST to local backend route that returns exec times
        const res = await axios.post(`${API_BASE}/exec-time/all-func-exec`, {
          appId,
        });

        const payload = res.data;
        let arr = [];

        if (Array.isArray(payload)) {
          arr = payload;
        } else if (payload && typeof payload === "object") {
          arr = Object.keys(payload).map((fname) => {
            const obj = payload[fname] || {};
            return {
              functionName: fname,
              executionCount: Number(
                obj.executionCount ?? obj.executionCount === 0
                  ? obj.executionCount
                  : obj.calls ?? 0
              ),
              executionTime: Number(obj.timeExecuted ?? obj.executionTime ?? 0),
            };
          });
        } else {
          arr = [];
        }

        if (mounted) setFunctionData(arr);
      } catch (error) {
        if (error.response?.status === 404) {
          console.warn("No record found for appId:", appId);
          if (mounted) setFunctionData([]);
        } else {
          console.error("Error fetching function exec times:", error);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [appId]);

  // Function.jsx (relevant part)
  return (
    <>
      <div
        id="function"
        className="p-4 mx-auto container max-w-7xl"
        style={{ marginTop: 82 }}
      >
        <div className="grid grid-cols-4 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {functionData.map((data) => (
            <FunctionCard
              key={data.functionName || Math.random()}
              appId={appId}
              functionName={data.functionName}
              executionCount={NumFormat(data.executionCount)}
              executionTime={TimeFormat(data.executionTime)}
            />
          ))}
        </div>
      </div>
    </>
  );
}

export default Function;
